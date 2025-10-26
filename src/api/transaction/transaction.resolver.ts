import { Args, Query, Resolver } from '@nestjs/graphql';

import { TransactionListArgs } from './args/transaction-list.args.js';
import { TransactionList } from './models/transaction-list.js';
import { TransactionService } from './transaction.service.js';

@Resolver()
export class TransactionResolver {
  constructor(private readonly transactionService: TransactionService) {}

  @Query(() => TransactionList)
  async transactionsByAddress(
    @Args('address') address: string,
    @Args() args: TransactionListArgs,
  ): Promise<TransactionList> {
    return this.transactionService.findByAddress(address, args);
  }

  @Query(() => Number)
  async transactionCount(@Args('address') address: string): Promise<number> {
    return this.transactionService.countByAddress(address);
  }

  @Query(() => TransactionList)
  async transactionsByValue(
    @Args() args: TransactionListArgs,
  ): Promise<TransactionList> {
    return this.transactionService.findByValue(args);
  }
}
