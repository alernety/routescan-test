import { Module } from '@nestjs/common';

import { ClickhouseModule } from '../clickhouse/clickhouse.module.js';
import { ConfigModule } from '../config/config.module.js';

import { SyncController } from './sync.controller.js';
import { SyncService } from './sync.service.js';

@Module({
  imports: [ConfigModule, ClickhouseModule],
  providers: [SyncService],
  controllers: [SyncController],
  exports: [SyncService],
})
export class SyncModule {}
