import {
  ClickHouseClient,
  ClickHouseLogLevel,
  createClient,
  type ClickHouseSettings,
} from '@clickhouse/client';
import type { NodeClickHouseClientConfigOptions } from '@clickhouse/client/dist/config.js';
import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';

import { ConfigService } from '../config/config.service.js';

@Injectable()
export class ClickhouseService implements OnModuleDestroy {
  private readonly logger = new Logger(ClickhouseService.name);
  public readonly client: ClickHouseClient;

  constructor(private readonly configService: ConfigService) {
    const config = this.getClickHouseConfig();
    this.client = createClient(config);
    this.logger.log('ClickHouse client initialized');
  }

  private getClickHouseConfig(): NodeClickHouseClientConfigOptions {
    const url = this.configService.getOrThrow('CLICKHOUSE_URL');
    const username = this.configService.getOrThrow('CLICKHOUSE_USERNAME');
    const password = this.configService.getOrThrow('CLICKHOUSE_PASSWORD');
    const database = this.configService.get('CLICKHOUSE_DATABASE', 'default');
    const debug = this.configService.get('CLICKHOUSE_DEBUG', false);
    const useGzip = this.configService.get('CLICKHOUSE_USE_GZIP', true);
    const maxOpenConnections = this.configService.get(
      'CLICKHOUSE_MAX_OPEN_CONNECTIONS',
      10,
    );

    const clickhouseSettings: ClickHouseSettings = {
      // date_time_input_format: 'best_effort',
      // date_time_output_format: 'iso',
    };

    return {
      url,
      username,
      password,
      database,
      clickhouse_settings: clickhouseSettings,
      compression: { response: useGzip, request: useGzip },
      max_open_connections: maxOpenConnections,
      application: 'routescan-api',
      ...(debug && { log: { level: ClickHouseLogLevel.TRACE } }),
    };
  }

  /**
   * Run SELECT command
   */
  async query<T = unknown>(
    query: string,
    params?: Record<string, unknown>,
  ): Promise<T[]> {
    try {
      const resultSet = await this.client.query({
        query,
        query_params: params,
        format: 'JSONEachRow',
      });

      return await resultSet.json<T>();
    } catch (error) {
      this.logger.error(`Query failed: ${query}`, error);
      throw error;
    }
  }

  /**
   * Run DDL command (CREATE, ALTER, DROP, etc.)
   */
  async exec(query: string): Promise<void> {
    try {
      await this.client.exec({ query });
    } catch (error) {
      this.logger.error(`Exec failed: ${query}`, error);
      throw error;
    }
  }

  /**
   * Insert batch
   */
  async insert<T extends Record<string, unknown>>(
    table: string,
    data: T[],
  ): Promise<void> {
    if (data.length === 0) {
      return;
    }

    try {
      await this.client.insert({
        table,
        values: data,
        format: 'JSONEachRow',
      });

      this.logger.debug(`Inserted ${data.length} rows into ${table}`);
    } catch (error) {
      this.logger.error(
        `Insert failed into ${table} with ${data.length} rows`,
        error,
      );
      throw error;
    }
  }

  /**
   * Check if connection to ClickHouse is active
   */
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.query<{ version: string }>(
        'SELECT version() as version',
      );
      this.logger.log(`ClickHouse connected: ${result[0]?.version}`);
      return true;
    } catch (error) {
      this.logger.error('ClickHouse health check failed', error);
      return false;
    }
  }

  /**
   * Close connection on shutdown
   */
  async onModuleDestroy(): Promise<void> {
    try {
      await this.client.close();
      this.logger.log('ClickHouse connection closed');
    } catch (error) {
      this.logger.error('Error closing ClickHouse connection', error);
    }
  }
}
