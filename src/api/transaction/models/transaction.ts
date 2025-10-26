import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'Transaction on blockchain C-Chain' })
export class Transaction {
  @Field()
  blockNumber: number;

  @Field()
  transactionIndex: number;

  @Field()
  from: string;

  @Field()
  to: string;

  @Field({ description: 'Used string to permit to use huge values' })
  value: string;

  @Field()
  gas: string;

  @Field()
  gasPrice: string;

  @Field({ nullable: true })
  gasUsed?: string;

  @Field()
  status: boolean;

  @Field({ description: 'Effectively is DateTime in ISO format' })
  timestamp: string;
}
