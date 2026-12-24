#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/358b3ef539dfd7b7e6b205d564e7da7c86a020c8cc9322816e88d899b6af4bbb/contract';
import startContract from '../../snapshots/358b3ef539dfd7b7e6b205d564e7da7c86a020c8cc9322816e88d899b6af4bbb/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d5c1dff689e16e04651fd63c268c858d24794122918c91df6b49c35e142035d4/contract';
import endContract from '../../snapshots/d5c1dff689e16e04651fd63c268c858d24794122918c91df6b49c35e142035d4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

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
