import { createReadStream } from 'fs';
import { createInterface } from 'readline';

import { NestFactory } from '@nestjs/core';

import { AppModule } from '../src/app.module.js';
import { ClickhouseService } from '../src/clickhouse/clickhouse.service.js';

interface CsvTransaction {
  timestamp: string;
  status: string;
  block_number: string;
  tx_index: string;
  from: string;
  to: string;
  value: string;
  gas_limit: string;
  gas_used: string;
  gas_price: string;
}

class OptimizedCsvImporter {
  private readonly BATCH_SIZE = 10000;
  private currentMainBatch: any[] = [];
  private currentAddressBatch: any[] = [];
  private processedCount = 0;
  private startTime = Date.now();

  constructor(private readonly clickhouse: ClickhouseService) {}

  async importCsv(filePath: string): Promise<void> {
    console.log(`🚀 Starting optimized CSV import from: ${filePath}`);

    // 1. Crea le tabelle ottimizzate
    await this.createOptimizedTables();

    // 2. Importa i dati
    const fileStream = createReadStream(filePath);
    const rl = createInterface({
      input: fileStream,
      crlfDelay: Infinity,
    });

    let isFirstLine = true;

    for await (const line of rl) {
      if (isFirstLine && this.isHeaderLine(line)) {
        console.log('📋 Skipping header line');
        isFirstLine = false;
        continue;
      }
      isFirstLine = false;

      try {
        const transaction = this.parseCsvLine(line);
        if (transaction) {
          await this.processTransaction(transaction);
        }
      } catch (error) {
        console.error('❌ Error processing line:', error);
      }
    }

    // Flush final batches
    await this.flushAllBatches();
    await this.printImportSummary();
  }

  private async createOptimizedTables(): Promise<void> {
    console.log('🗃️ Creating optimized tables...');

    // Tabella principale per tutte le transazioni
    await this.clickhouse.exec(`
      CREATE TABLE IF NOT EXISTS transactions (
        blockNumber UInt64,
        transactionIndex UInt32,
        from String,
        to String,
        value String,
        gas String,
        gasPrice String,
        gasUsed String,
        status UInt8,
        timestamp DateTime64(3)
      )
      ENGINE = MergeTree
      ORDER BY (blockNumber, transactionIndex)
      PARTITION BY toYYYYMM(timestamp)
    `);

    // Tabella DENORMALIZZATA per query ultra-veloci per indirizzo
    await this.clickhouse.exec(`
      CREATE TABLE IF NOT EXISTS transactions_by_address (
        involvedAddress String,
        blockNumber UInt64,
        transactionIndex UInt32,
        value String,
        from String,
        to String,
        gas String,
        gasPrice String,
        gasUsed String,
        timestamp DateTime64(3),
        status UInt8
      )
      ENGINE = MergeTree
      ORDER BY (involvedAddress, blockNumber, transactionIndex)
      PARTITION BY substring(involvedAddress, 1, 2)
    `);

    // Indici per query aggiuntive
    await this.clickhouse.exec(`
      ALTER TABLE transactions 
      ADD INDEX from_idx (from) TYPE bloom_filter GRANULARITY 1
    `);

    await this.clickhouse.exec(`
      ALTER TABLE transactions 
      ADD INDEX to_idx (to) TYPE bloom_filter GRANULARITY 1
    `);

    console.log('✅ Optimized tables created successfully');
  }

  private isHeaderLine(line: string): boolean {
    return line.includes('timestamp') && line.includes('block_number');
  }

  private parseCsvLine(line: string): CsvTransaction | null {
    const columns = line.split(',');

    if (columns.length !== 10) {
      console.warn(`⚠️ Skipping invalid line (${columns.length} columns)`);
      return null;
    }

    return {
      timestamp: columns.at(0)!.trim(),
      status: columns.at(1)!.trim(),
      block_number: columns.at(2)!.trim(),
      tx_index: columns.at(3)!.trim(),
      from: columns.at(4)!.trim().slice(1, -1),
      to: columns.at(5)!.trim().slice(1, -1),
      value: columns.at(6)!.trim(),
      gas_limit: columns.at(7)!.trim(),
      gas_used: columns.at(8)!.trim(),
      gas_price: columns.at(9)!.trim(),
    };
  }

  private transformTransaction(csvTx: CsvTransaction): {
    main: any;
    address: any[];
  } {
    const from = csvTx.from.toLowerCase();
    const to = csvTx.to.toLowerCase();
    const timestamp = new Date(csvTx.timestamp).toISOString().slice(0, -1);

    const mainTransaction = {
      blockNumber: Number(csvTx.block_number),
      transactionIndex: Number(csvTx.tx_index),
      from,
      to,
      value: csvTx.value,
      gas: csvTx.gas_limit,
      gasPrice: csvTx.gas_price,
      gasUsed: csvTx.gas_used,
      status: csvTx.status === 'true' || csvTx.status === '1' ? 1 : 0,
      timestamp,
    };

    // Creazione record denormalizzati per query per indirizzo
    const addressTransactions: unknown[] = [];

    if (from && from !== 'null') {
      addressTransactions.push({
        involvedAddress: from,
        blockNumber: mainTransaction.blockNumber,
        transactionIndex: mainTransaction.transactionIndex,
        value: mainTransaction.value,
        from: mainTransaction.from,
        to: mainTransaction.to,
        timestamp: mainTransaction.timestamp,
        status: mainTransaction.status,
      });
    }

    if (to && to !== 'null') {
      addressTransactions.push({
        involvedAddress: to,
        blockNumber: mainTransaction.blockNumber,
        transactionIndex: mainTransaction.transactionIndex,
        value: mainTransaction.value,
        from: mainTransaction.from,
        to: mainTransaction.to,
        timestamp: mainTransaction.timestamp,
        status: mainTransaction.status,
      });
    }

    return {
      main: mainTransaction,
      address: addressTransactions,
    };
  }

  private async processTransaction(csvTx: CsvTransaction): Promise<void> {
    const transformed = this.transformTransaction(csvTx);

    this.currentMainBatch.push(transformed.main);
    this.currentAddressBatch.push(...transformed.address);

    if (this.currentMainBatch.length >= this.BATCH_SIZE) {
      await this.flushAllBatches();
    }

    this.processedCount++;

    if (this.processedCount % 50000 === 0) {
      this.logProgress();
    }
  }

  private async flushAllBatches(): Promise<void> {
    if (this.currentMainBatch.length === 0) {
      return;
    }

    const mainBatch = [...this.currentMainBatch];
    const addressBatch = [...this.currentAddressBatch];

    this.currentMainBatch = [];
    this.currentAddressBatch = [];

    try {
      // Inserimento PARALLELO per massime performance
      await Promise.all([
        this.clickhouse.insert('transactions', mainBatch),
        this.clickhouse.insert('transactions_by_address', addressBatch),
      ]);

      console.log(
        `✅ Inserted ${mainBatch.length} transactions + ${addressBatch.length} address records`,
      );
    } catch (error) {
      console.error('❌ Batch insertion failed:', error);
      // Fallback: prova ad inserire una tabella alla volta
      try {
        await this.clickhouse.insert('transactions', mainBatch);
        console.log(
          `✅ Inserted ${mainBatch.length} main transactions (fallback)`,
        );
      } catch (e) {
        console.error('❌ Failed to insert main transactions:', e);
      }
    }
  }

  private logProgress(): void {
    const elapsed = (Date.now() - this.startTime) / 1000;
    const rate = this.processedCount / elapsed;
    console.log(
      `📊 Processed ${this.processedCount.toLocaleString()} transactions (${rate.toFixed(2)} tx/sec)`,
    );
  }

  private async printImportSummary(): Promise<void> {
    const elapsed = (Date.now() - this.startTime) / 1000;
    const rate = this.processedCount / elapsed;

    console.log('\n🎉 === IMPORT SUMMARY ===');
    console.log(
      `📈 Total transactions: ${this.processedCount.toLocaleString()}`,
    );
    console.log(`⏱️  Time elapsed: ${elapsed.toFixed(2)} seconds`);
    console.log(`🚀 Average rate: ${rate.toFixed(2)} transactions/second`);

    // Verifica finale con tipi corretti
    try {
      const [mainCountResult, addressCountResult] = await Promise.all([
        this.clickhouse.query<{ count: string }>(
          'SELECT count() as count FROM transactions',
        ),
        this.clickhouse.query<{ count: string }>(
          'SELECT count() as count FROM transactions_by_address',
        ),
      ]);

      // Access data through the .data property
      const mainCount = mainCountResult.at(0)?.count ?? '0';
      const addressCount = addressCountResult.at(0)?.count ?? '0';

      console.log(
        `🗃️  Main table: ${parseInt(mainCount).toLocaleString()} transactions`,
      );
      console.log(
        `🏠 Address table: ${parseInt(addressCount).toLocaleString()} records`,
      );
    } catch (error) {
      console.log('⚠️  Could not verify final counts');
    }

    console.log('========================\n');
  }
}

// Esecuzione principale
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('❌ Usage: npm run import:csv -- <path-to-csv-file>');
    console.error('💡 Example: npm run import:csv -- ./43114_txs.csv');
    process.exit(1);
  }

  const csvFilePath = args.at(0)!;

  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const clickhouseService = app.get(ClickhouseService);
    const importer = new OptimizedCsvImporter(clickhouseService);

    await importer.importCsv(csvFilePath);
    console.log('✅ CSV import completed successfully!');
  } catch (error) {
    console.error('❌ CSV import failed:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

// Gestione graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n⏹️  Import interrupted by user');
  process.exit(1);
});

main();
