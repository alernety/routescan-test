import { Module } from '@nestjs/common';

import { ConfigModule } from '../config/config.module.js';

import { ClickhouseService } from './clickhouse.service.js';

@Module({
  imports: [ConfigModule],
  providers: [ClickhouseService],
  exports: [ClickhouseService],
})
export class ClickhouseModule {}
