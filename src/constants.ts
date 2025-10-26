/* eslint-disable @typescript-eslint/no-magic-numbers */
import { HttpStatus } from '@nestjs/common';

export enum EEnvironment {
  DEVELOPMENT = 'development',
  TEST = 'test',
  PRODUCTION = 'production',
}

export enum ELogLevel {
  ERROR = 'error',
  WARN = 'warn',
  LOG = 'log',
  DEBUG = 'debug',
  VERBOSE = 'verbose',
}

export enum EDomainPath {
  APP = 'app',
}

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const BYTE = 1;
export const BINARY_EXPONENTIAL_MULTIPLIER = 1024;
export const KIBIBYTE = BINARY_EXPONENTIAL_MULTIPLIER * BYTE;
export const MEBIBYTE = BINARY_EXPONENTIAL_MULTIPLIER * KIBIBYTE;
export const GIBIBYTE = BINARY_EXPONENTIAL_MULTIPLIER * MEBIBYTE;
export const PORT_MAX = 65535;
export const SERVER_ERROR_STATUS_CODE_GROUP = HttpStatus.INTERNAL_SERVER_ERROR;
export const CLIENT_ERROR_STATUS_CODE_GROUP = HttpStatus.BAD_REQUEST;
export const OK_STATUS_CODE_GROUP = HttpStatus.OK;
export const INTEGER_SIGNED_32_BIT_MAX = 2 ** 31 - 1;

export const NODE_ENV_DEFAULT = EEnvironment.DEVELOPMENT;
export const PROJECT_NAME_DEFAULT = 'project-name';
export const GLOBAL_PREFIX_DEFAULT = '';
export const REQUEST_TIMEOUT_DEFAULT = 60000;
export const REST_HOST_DEFAULT = '127.0.0.1';
export const REST_PORT_DEFAULT = 3000;
// 1 millisecond (no cache)
export const OFFSET_DEFAULT = 0;
export const LIMIT_DEFAULT = 10;
export const SYNC_INTERVAL_DEFAULT = 15_000;
export const BATCH_SIZE_DEFAULT = 100;

export const LIMIT_MAX = 100;
export const GRACEFUL_SHUTDOWN_TIMEOUT_MS = SECOND;
export const REFRESH_THRESHOLD_MS = 20 * SECOND;
export const STRING_LENGTH_MAX = 1000;
export const JSON_LENGTH_MAX = 1000;

export const httpStatusNameMap = new Map(
  Object.entries(HttpStatus)
    .filter((item): item is [string, string] => typeof item[1] !== 'number')
    .map((item) => [Number(item[0]), item[1]]),
);
