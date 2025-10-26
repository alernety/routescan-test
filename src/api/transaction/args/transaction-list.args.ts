import { ArgsType, Field, Int } from '@nestjs/graphql';
import { Max, Min } from 'class-validator';

import { ESortOrder } from '../../../api/types.js';

@ArgsType()
export class TransactionListArgs {
  @Min(0)
  @Field(() => Int)
  offset = 0;

  @Min(1)
  @Max(100)
  @Field(() => Int)
  limit = 25;

  @Field(() => ESortOrder)
  order: ESortOrder = ESortOrder.DESC;
}
