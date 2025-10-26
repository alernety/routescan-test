import type { IRawTransaction } from './raw-transaction.js';

export interface IBlockWithTransactions {
  number: bigint;
  timestamp: bigint;
  transactions: IRawTransaction[];
}
