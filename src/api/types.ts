import { registerEnumType } from '@nestjs/graphql';

export enum ESortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}
registerEnumType(ESortOrder, { name: 'ESortOrder' });
