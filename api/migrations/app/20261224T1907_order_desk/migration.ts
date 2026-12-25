#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b43a4900bcbbf113a1c85135549e637b39a5f5d5292cc01e6d018c464d1241a7/contract';
import endContract from '../../snapshots/b43a4900bcbbf113a1c85135549e637b39a5f5d5292cc01e6d018c464d1241a7/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d5c1dff689e16e04651fd63c268c858d24794122918c91df6b49c35e142035d4/contract';
import startContract from '../../snapshots/d5c1dff689e16e04651fd63c268c858d24794122918c91df6b49c35e142035d4/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  placeholder,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'KitchenTicketLine',
        constraint: 'KitchenTicketLine_orderItemId_outletId_companyId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'KitchenTicketLine',
        constraint: 'KitchenTicketLine_ticketId_outletId_companyId_fkey',
        kind: 'foreignKey',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'KitchenTicketLine',
        index: 'KitchenTicketLine_orderItemId_outletId_companyId_idx_9311992f',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'KitchenTicketLine',
        index: 'KitchenTicketLine_ticketId_outletId_companyId_idx_4b89d115',
      }),
      this.createTable({
        schema: 'public',
        table: 'MenuImportRow',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('menuImportId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('rawDataJson', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceActive', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceCode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceKitchen', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceRate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceRow', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'MenuImport',
        column: col('outletId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'MenuItem',
        column: col('portion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'MenuItem',
        column: col('sourceCode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'KitchenTicketLine',
        column: col('orderId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.dataTransform(endContract, 'backfill-KitchenTicketLine-orderId', {
        backfillsColumn: { schema: 'public', table: 'KitchenTicketLine', column: 'orderId' },
        check: () => placeholder('KitchenTicketLine.orderId:check'),
        run: () => placeholder('KitchenTicketLine.orderId:run'),
      }),
      this.setNotNull({ schema: 'public', table: 'KitchenTicketLine', column: 'orderId' }),
      this.addUnique({
        schema: 'public',
        table: 'KitchenTicket',
        constraint: 'KitchenTicket_id_orderId_outletId_companyId_key',
        columns: ['id', 'orderId', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuImport',
        constraint: 'MenuImport_id_companyId_key',
        columns: ['id', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuImportRow',
        constraint: 'MenuImportRow_menuImportId_sourceRow_key',
        columns: ['menuImportId', 'sourceRow'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'OrderItem',
        constraint: 'OrderItem_id_orderId_outletId_companyId_key',
        columns: ['id', 'orderId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicketLine',
        index: 'KitchenTicketLine_orderItemId_orderId_outletId_company_94290d0a',
        columns: ['orderItemId', 'orderId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicketLine',
        index: 'KitchenTicketLine_ticketId_orderId_outletId_companyId__223ba6bb',
        columns: ['ticketId', 'orderId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuImport',
        index: 'MenuImport_companyId_createdAt_idx_5377e5d5',
        columns: ['companyId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuImport',
        index: 'MenuImport_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuImportRow',
        index: 'MenuImportRow_companyId_menuImportId_idx_7f207816',
        columns: ['companyId', 'menuImportId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuImportRow',
        index: 'MenuImportRow_menuImportId_companyId_idx_ac9f203d',
        columns: ['menuImportId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_companyId_sourceCode_idx_ff5b7612',
        columns: ['companyId', 'sourceCode'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'KitchenTicketLine',
        foreignKey: {
          name: 'KitchenTicketLine_orderItemId_orderId_outletId_companyId_fkey',
          columns: ['orderItemId', 'orderId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'OrderItem',
            columns: ['id', 'orderId', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'KitchenTicketLine',
        foreignKey: {
          name: 'KitchenTicketLine_ticketId_orderId_outletId_companyId_fkey',
          columns: ['ticketId', 'orderId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'KitchenTicket',
            columns: ['id', 'orderId', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuImport',
        foreignKey: {
          name: 'MenuImport_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuImportRow',
        foreignKey: {
          name: 'MenuImportRow_menuImportId_companyId_fkey',
          columns: ['menuImportId', 'companyId'],
          references: { schema: 'public', table: 'MenuImport', columns: ['id', 'companyId'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
