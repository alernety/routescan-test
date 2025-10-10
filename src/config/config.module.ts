import { Module } from '@nestjs/common';
import { ConfigModule as NestjsConfigModule } from '@nestjs/config';

import { EEnvironment } from '../constants.js';

import { validate } from './config.js';
import { ConfigService } from './config.service.js';

@Module({
  imports: [
    NestjsConfigModule.forRoot({
      cache: true,
      envFilePath: [
        '.env.development.local',
        process.env.NODE_ENV === EEnvironment.TEST ? '.env.local-test' : '.env',
      ],
      validate,
      expandVariables: true,
    }),
  ],
  providers: [ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
