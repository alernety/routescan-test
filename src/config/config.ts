/* eslint-disable @typescript-eslint/naming-convention */
import { Transform, Type, plainToInstance } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

import {
  BATCH_SIZE_DEFAULT,
  EEnvironment,
  ELogLevel,
  GLOBAL_PREFIX_DEFAULT,
  INTEGER_SIGNED_32_BIT_MAX,
  NODE_ENV_DEFAULT,
  PORT_MAX,
  PROJECT_NAME_DEFAULT,
  REQUEST_TIMEOUT_DEFAULT,
  REST_HOST_DEFAULT,
  REST_PORT_DEFAULT,
  SYNC_INTERVAL_DEFAULT,
} from '../constants.js';

export class Config {
  /**
   * Common
   */

  @IsEnum(EEnvironment)
  NODE_ENV = NODE_ENV_DEFAULT;

  @IsNotEmpty()
  @IsString()
  ROOT_DIRECTORY = process.cwd();

  @IsNotEmpty()
  @IsString()
  PROJECT_NAME = PROJECT_NAME_DEFAULT;

  @MinLength(0)
  @IsString()
  GLOBAL_PREFIX = GLOBAL_PREFIX_DEFAULT;

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  SWAGGER: boolean = true;

  @ValidateIf((obj, val) => val !== undefined)
  @Transform(({ value }: { value: string }) =>
    value.length ? value.split(/,\s*/u) : [],
  )
  @IsNotEmpty({ each: true })
  @IsString({ each: true })
  @IsArray()
  CORS_ORIGIN?: string[];

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  SHOW_ERROR_STACK: boolean = false;

  @Type(() => Number)
  @Max(INTEGER_SIGNED_32_BIT_MAX)
  @Min(0)
  @IsInt()
  REQUEST_TIMEOUT: number = REQUEST_TIMEOUT_DEFAULT;

  /**
   * REST
   */

  @IsNotEmpty()
  @IsString()
  REST_HOST = REST_HOST_DEFAULT;

  @Type(() => Number)
  @Max(PORT_MAX)
  @Min(0)
  @IsInt()
  REST_PORT: number = REST_PORT_DEFAULT;

  /**
   * Logger
   */

  @ValidateIf((obj, val) => val !== undefined)
  @Transform(({ value }: { value: string }) =>
    (value.length ? value.split(/,\s*/u) : []).map((level) =>
      level === 'info' ? ELogLevel.LOG : level,
    ),
  )
  @IsEnum(ELogLevel, { each: true })
  @IsArray()
  LOGGER_LEVELS: ELogLevel[] = [];

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  LOGGER_ONLY_JSON: boolean = false;

  /**
   * ClickHouse
   */

  @ValidateIf((obj, val) => val !== undefined)
  @IsString()
  CLICKHOUSE_URL?: string;

  @ValidateIf((obj, val) => val !== undefined)
  @IsString()
  CLICKHOUSE_USERNAME?: string;

  @ValidateIf((obj, val) => val !== undefined)
  @IsString()
  CLICKHOUSE_PASSWORD?: string;

  @ValidateIf((obj, val) => val !== undefined)
  @IsString()
  CLICKHOUSE_DATABASE?: string;

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  CLICKHOUSE_DEBUG: boolean = false;

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  CLICKHOUSE_USE_GZIP: boolean = false;

  @ValidateIf((obj, val) => val !== undefined)
  @Type(() => Number)
  @Max(INTEGER_SIGNED_32_BIT_MAX)
  @Min(1)
  @IsInt()
  CLICKHOUSE_MAX_OPEN_CONNECTIONS?: number;

  /**
   * Sync
   */

  @ValidateIf((obj, val) => val !== undefined)
  @Type(() => Number)
  @Max(INTEGER_SIGNED_32_BIT_MAX)
  @Min(1)
  @IsInt()
  SYNC_INTERVAL = SYNC_INTERVAL_DEFAULT;

  @ValidateIf((obj, val) => val !== undefined)
  @Type(() => Number)
  @Max(INTEGER_SIGNED_32_BIT_MAX)
  @Min(1)
  @IsInt()
  BATCH_SIZE = BATCH_SIZE_DEFAULT;
}

/**
 *
 */
export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(Config, config, {
    exposeDefaultValues: true,
  });

  const errors = validateSync(validatedConfig, { whitelist: true });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }

  console.log('env:', JSON.stringify(validatedConfig));

  return validatedConfig;
}
