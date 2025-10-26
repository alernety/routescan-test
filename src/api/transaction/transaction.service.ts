import { Injectable } from '@nestjs/common';

import { ClickhouseService } from '../../clickhouse/clickhouse.service.js';

import type { TransactionListArgs } from './args/transaction-list.args.js';
import { TransactionList } from './models/transaction-list.js';
import { Transaction } from './models/transaction.js';

@Injectable()
export class TransactionService {
  constructor(private readonly clickhouse: ClickhouseService) {}

  /**
   * Find all transactions with involved address (from OR to)
   */
  async findByAddress(
    address: string,
    { order, ...args }: TransactionListArgs,
  ): Promise<TransactionList> {
    // Use optimized table transactions_by_address for better performance
    const query = `
      SELECT 
        blockNumber,
        transactionIndex,
        from,
        to,
        value,
        gas,
        gasPrice,
        gasUsed,
        status,
        timestamp
      FROM transactions_by_address 
      WHERE involvedAddress = {address: String}
      ORDER BY blockNumber ${order}, transactionIndex ${order}
      LIMIT {limit: UInt32}
      OFFSET {offset: UInt32}
    `;

    const items = await this.clickhouse.query<Transaction>(query, {
      address: address.toLowerCase(),
      ...args,
    });

    const total = await this.countByAddress(address);

    return {
      items,
      total,
    };
  }

  /**
   * Count transactions for address
   */
  async countByAddress(address: string): Promise<number> {
    const query = `
      SELECT count() as count 
      FROM transactions_by_address 
      WHERE involvedAddress = {address: String}
    `;

    const result = await this.clickhouse.query<{ count: string }>(query, {
      address: address.toLowerCase(),
    });

    return Number(result[0]?.count || 0);
  }

  /**
   * Count transactions total
   */
  async countTotal(): Promise<number> {
    const query = `
      SELECT count() as count 
      FROM transactions
    `;

    const result = await this.clickhouse.query<{ count: string }>(query);

    return Number(result[0]?.count || 0);
  }

  async findByValue({
    order,
    ...args
  }: TransactionListArgs): Promise<TransactionList> {
    const query = `
      SELECT 
        blockNumber,
        transactionIndex,
        from,
        to,
        value,
        gas,
        gasPrice,
        gasUsed,
        status,
        timestamp
      FROM transactions 
      ORDER BY CAST(value AS UInt256) ${order}
      LIMIT {limit: UInt32}
      OFFSET {offset: UInt32}
    `;

    const items = await this.clickhouse.query<Transaction>(query, args);

    const total = await this.countTotal();

    return {
      items,
      total,
    };
  }

  async healthCheck(): Promise<boolean> {
    return this.clickhouse.healthCheck();
  }
}
