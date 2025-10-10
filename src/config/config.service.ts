import { Injectable, Logger } from '@nestjs/common';
import {
  ConfigService as NestjsConfigService,
  type NoInferType,
  type Path,
  type PathValue,
} from '@nestjs/config';

import { Config } from './config.js';

@Injectable()
export class ConfigService {
  private readonly logger = new Logger(ConfigService.name);

  /**
   *
   */
  constructor(
    private readonly nestjsConfigService: NestjsConfigService<Config, true>,
  ) {}

  /**
   *
   */
  get<P extends Path<Config>, R = PathValue<Config, P>>(propertyPath: P): R;
  get<P extends Path<Config>, R = PathValue<Config, P>>(
    propertyPath: P,
    defaultValue: Exclude<NoInferType<R>, undefined>,
  ): Exclude<R, undefined>;
  get<P extends Path<Config>, R = PathValue<Config, P>>(
    propertyPath: P,
    defaultValue?: Exclude<NoInferType<R>, undefined>,
  ): R | Exclude<R, undefined> {
    return defaultValue
      ? this.nestjsConfigService.get(propertyPath, defaultValue, {
          infer: true,
        })
      : this.nestjsConfigService.get(propertyPath, { infer: true });
  }

  /**
   *
   */
  getOrThrow<P extends Path<Config>, R = PathValue<Config, P>>(
    propertyPath: P,
    defaultValue?: Exclude<NoInferType<R>, undefined>,
  ): Exclude<R, undefined> {
    return defaultValue
      ? this.nestjsConfigService.getOrThrow(propertyPath, defaultValue, {
          infer: true,
        })
      : this.nestjsConfigService.getOrThrow(propertyPath, { infer: true });
  }
}
