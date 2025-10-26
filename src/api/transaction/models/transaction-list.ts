import { Field, Int, ObjectType } from '@nestjs/graphql';

import { Transaction } from './transaction.js';

@ObjectType()
export class TransactionList {
  @Field((_type) => Int)
  total: number;

  @Field((_type) => [Transaction])
  items: Transaction[];
}
