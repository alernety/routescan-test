import { Module } from '@nestjs/common';

import { ClickhouseModule } from '../../clickhouse/clickhouse.module.js';

import { TransactionResolver } from './transaction.resolver.js';
import { TransactionService } from './transaction.service.js';

@Module({
  imports: [ClickhouseModule],
  providers: [TransactionService, TransactionResolver],
})
export class TransactionModule {}
