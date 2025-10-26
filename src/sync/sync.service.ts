import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { createPublicClient, http, type PublicClient } from 'viem';
import { avalanche } from 'viem/chains';

import { ClickhouseService } from '../clickhouse/clickhouse.service.js';
import { ConfigService } from '../config/config.service.js';

import type { IBlockWithTransactions } from './models/block-with-transactions.js';
import type { IRawTransaction } from './models/raw-transaction.js';

@Injectable()
export class SyncService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SyncService.name);
  private readonly client: PublicClient;
  private isSyncing = false;
  private latestSyncedBlock = 0n;
  private readonly BATCH_SIZE;
  private readonly SYNC_INTERVAL;

  constructor(
    private readonly configService: ConfigService,
    private readonly clickhouse: ClickhouseService,
  ) {
    this.BATCH_SIZE = this.configService.get('BATCH_SIZE');
    this.SYNC_INTERVAL = this.configService.get('SYNC_INTERVAL');

    this.client = createPublicClient({
      chain: avalanche,
      transport: http('https://api.avax.network/ext/bc/C/rpc'),
      batch: {
        multicall: true,
      },
    });
  }

  async onApplicationBootstrap() {
    await this.initializeSync();
    this.startSyncInterval();
  }

  /**
   * Init a sync by retrieving the last processed block
   */
  private async initializeSync(): Promise<void> {
    try {
      // Retrieve the latest processed block from database
      const result = await this.clickhouse.query<{ max_block: string }>(`
        SELECT max(blockNumber) as max_block FROM transactions
      `);

      this.latestSyncedBlock = result[0]?.max_block
        ? BigInt(result[0].max_block)
        : 0n;

      this.logger.log(`Sync initialized from block ${this.latestSyncedBlock}`);
    } catch (error) {
      this.logger.error('Failed to initialize sync:', error);
      // If transactions does not exists, start with current block - 1000
      const currentBlock = await this.client.getBlockNumber();
      this.latestSyncedBlock = currentBlock - 1000n;
      this.logger.log(
        `Fallback: starting from block ${this.latestSyncedBlock}`,
      );
    }
  }

  /**
   * Start sync interval
   */
  private startSyncInterval(): void {
    setInterval(() => this.syncNewBlocks(), this.SYNC_INTERVAL);
  }

  /**
   * Sync new blocks
   */
  private async syncNewBlocks(): Promise<void> {
    if (this.isSyncing) {
      this.logger.debug('Sync already in progress, skipping...');
      return;
    }

    this.isSyncing = true;

    try {
      const currentBlock = await this.client.getBlockNumber();

      if (currentBlock <= this.latestSyncedBlock) {
        this.logger.debug('No new blocks to sync');
        return;
      }

      this.logger.log(
        `Syncing blocks from ${this.latestSyncedBlock + 1n} to ${currentBlock}`,
      );

      // Process the blocks in batch to prevent memory overflow
      const blocksToProcess = Number(currentBlock - this.latestSyncedBlock);
      const batchCount = Math.ceil(blocksToProcess / this.BATCH_SIZE);

      for (let batch = 0; batch < batchCount; batch++) {
        const startBlock =
          this.latestSyncedBlock + 1n + BigInt(batch * this.BATCH_SIZE);
        const endBlock = BigInt(
          Math.min(
            Number(startBlock) + this.BATCH_SIZE - 1,
            Number(currentBlock),
          ),
        );

        await this.processBlockRange(startBlock, endBlock);
        this.latestSyncedBlock = endBlock;
      }

      this.logger.log(`Sync completed up to block ${currentBlock}`);
    } catch (error) {
      this.logger.error('Error during block sync:', error);
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Process range of blocks
   */
  private async processBlockRange(
    startBlock: bigint,
    endBlock: bigint,
  ): Promise<void> {
    const blockNumbers = Array.from(
      { length: Number(endBlock - startBlock + 1n) },
      (_, i) => startBlock + BigInt(i),
    );

    const blocks = await Promise.allSettled(
      blockNumbers.map((blockNumber) =>
        this.getBlockWithTransactions(blockNumber),
      ),
    );

    const validBlocks = blocks
      .filter(
        (result): result is PromiseFulfilledResult<IBlockWithTransactions> =>
          result.status === 'fulfilled',
      )
      .map((result) => result.value);

    await this.processBlocksBatch(validBlocks);
  }

  /**
   * Retrieve a block with it's transactions
   */
  private async getBlockWithTransactions(
    blockNumber: bigint,
  ): Promise<IBlockWithTransactions> {
    try {
      const block = await this.client.getBlock({
        blockNumber,
        includeTransactions: true,
      });

      return {
        number: block.number,
        timestamp: block.timestamp,
        transactions: block.transactions as IRawTransaction[],
      };
    } catch (error) {
      this.logger.warn(`Failed to get block ${blockNumber}:`, error);
      throw error;
    }
  }

  /**
   * Process the batch of blocks and insert them in database
   */
  private async processBlocksBatch(
    blocks: IBlockWithTransactions[],
  ): Promise<void> {
    const transactions = blocks.flatMap((block) =>
      block.transactions
        .filter((tx) => tx.to !== null) // Filtra le contract creations
        .map((tx) => this.transformTransaction(tx, block)),
    );

    if (transactions.length === 0) {
      this.logger.debug('No transactions to insert in this batch');
      return;
    }

    try {
      await this.insertTransactionsBatch(transactions);
      this.logger.log(
        `Inserted ${transactions.length} transactions from ${blocks.length} blocks`,
      );
    } catch (error) {
      this.logger.error('Failed to insert transactions batch:', error);
    }
  }

  /**
   * Transform transaction to database format
   */
  private transformTransaction(
    tx: IRawTransaction,
    block: IBlockWithTransactions,
  ) {
    return {
      blockNumber: Number(tx.blockNumber),
      transactionIndex: tx.transactionIndex,
      from: tx.from.toLowerCase(),
      to: tx.to?.toLowerCase() || '',
      value: tx.value.toString(),
      gas: tx.gas.toString(),
      gasPrice: tx.gasPrice.toString(),
      gasUsed: '0', // Will be updated when available
      status: true, // Assumes success (should be verified with getTransactionReceipt)
      timestamp: new Date(Number(block.timestamp) * 1000)
        .toISOString()
        .slice(0, -1),
      // Column for optimized table
      involvedAddress: tx.from.toLowerCase(),
    };
  }

  /**
   * Insert a batch of transactions in database
   */
  private async insertTransactionsBatch(
    transactions: ReturnType<typeof this.transformTransaction>[],
  ): Promise<void> {
    // Prepare data for the transactions_by_address table
    const addressTransactions = transactions.flatMap((tx) => [
      { ...tx, involvedAddress: tx.from.toLowerCase() },
      { ...tx, involvedAddress: tx.to.toLowerCase() },
    ]);

    // Insert in both tables in parallel
    await Promise.all([
      this.clickhouse.insert('transactions', transactions),
      this.clickhouse.insert('transactions_by_address', addressTransactions),
    ]);
  }

  /**
   * Method to start sync manually
   */
  async manualSync(): Promise<void> {
    this.logger.log('Manual sync triggered');
    await this.syncNewBlocks();
  }

  /**
   * Return state of the current sync
   */
  getSyncStatus() {
    return {
      isSyncing: this.isSyncing,
      latestSyncedBlock: this.latestSyncedBlock.toString(),
      timestamp: new Date().toISOString(),
    };
  }
}
