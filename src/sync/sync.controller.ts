import { Controller, Get, Post } from '@nestjs/common';

import { SyncService } from './sync.service.js';

@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Get('status')
  getStatus() {
    return this.syncService.getSyncStatus();
  }

  @Post('trigger')
  async triggerSync() {
    await this.syncService.manualSync();
    return { message: 'Sync triggered successfully' };
  }
}
