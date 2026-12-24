#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/358b3ef539dfd7b7e6b205d564e7da7c86a020c8cc9322816e88d899b6af4bbb/contract';
import endContract from '../../snapshots/358b3ef539dfd7b7e6b205d564e7da7c86a020c8cc9322816e88d899b6af4bbb/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f45ac6bca390e8c03f76eed37da46e76ad8f93c73eb7379f9ed29073befea8fc/contract';
import startContract from '../../snapshots/f45ac6bca390e8c03f76eed37da46e76ad8f93c73eb7379f9ed29073befea8fc/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'BusinessDay',
        column: col('openedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Company',
        column: col('fssaiNo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'OrderItem',
        column: col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'OutletMenuItem',
        column: col('sellAlone', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'BusinessDay',
        index: 'BusinessDay_openedById_companyId_idx_2697d50f',
        columns: ['openedById', 'companyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BusinessDay',
        foreignKey: {
          name: 'BusinessDay_openedById_companyId_fkey',
          columns: ['openedById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
