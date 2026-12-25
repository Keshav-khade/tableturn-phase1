#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/358b3ef539dfd7b7e6b205d564e7da7c86a020c8cc9322816e88d899b6af4bbb/contract';
import startContract from '../../snapshots/358b3ef539dfd7b7e6b205d564e7da7c86a020c8cc9322816e88d899b6af4bbb/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b7b6cb5577b80112b699e745a1229c7adf05d679c177c479917891f7f1b0c9ac/contract';
import endContract from '../../snapshots/b7b6cb5577b80112b699e745a1229c7adf05d679c177c479917891f7f1b0c9ac/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'Order',
        constraint: 'Order_source_check_853e7caa',
      }),
      this.addColumn({
        schema: 'public',
        table: 'MenuItem',
        column: col('portion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Order',
        constraint: 'Order_source_check_6e6548bc',
        expression: sql`"source" IN ('TABLE_QR', 'COUNTER', 'CAPTAIN', 'ORDER_DESK')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
