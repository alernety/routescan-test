export interface IRawTransaction {
  blockHash?: string;
  blockNumber: bigint;
  transactionIndex: number;
  from: string;
  to: string | null;
  value: bigint;
  gas: bigint;
  gasPrice: bigint;
  hash: string;
  input: string;
}
