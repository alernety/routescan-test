import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { MercuriusDriver, type MercuriusDriverConfig } from '@nestjs/mercurius';

import { ClickhouseModule } from '../clickhouse/clickhouse.module.js';
import { GraphqlOptions } from '../options/graphql.options.js';

@Module({
  imports: [
    ClickhouseModule,
    GraphQLModule.forRootAsync<MercuriusDriverConfig>({
      driver: MercuriusDriver,
      useClass: GraphqlOptions,
    }),
  ],
  providers: [],
})
export class ApiModule {}
