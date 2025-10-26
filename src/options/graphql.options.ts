import { join } from 'path';

import { Injectable } from '@nestjs/common';
import type { GqlOptionsFactory } from '@nestjs/graphql';
import type { MercuriusDriverConfig } from '@nestjs/mercurius';

@Injectable()
export class GraphqlOptions implements GqlOptionsFactory {
  createGqlOptions(): MercuriusDriverConfig {
    return {
      autoSchemaFile: 'src/schema.gql',
      subscription: true,
      sortSchema: true,
      graphiql: true,
    };
  }
}
