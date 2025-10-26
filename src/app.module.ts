import { Module } from '@nestjs/common';

import { ApiModule } from './api/api.module.js';
import { SyncModule } from './sync/sync.module.js';

@Module({
  imports: [ApiModule, SyncModule],
})
export class AppModule {}
