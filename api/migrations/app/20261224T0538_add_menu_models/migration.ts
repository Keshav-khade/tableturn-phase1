#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/9907a22a7cb862a3f6bbc920a189b6656cdce561e943246c83815d3dc4c684ef/contract';
import endContract from '../../snapshots/9907a22a7cb862a3f6bbc920a189b6656cdce561e943246c83815d3dc4c684ef/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ec3255caab4a0b02751be8d13b7facef2e16d4b6385823d5dee564ed9e936fe9/contract';
import startContract from '../../snapshots/ec3255caab4a0b02751be8d13b7facef2e16d4b6385823d5dee564ed9e936fe9/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'MenuItem',
        columns: [
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('choices', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('comboItems', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('dailyLimit', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('gstRate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('itemCode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('portion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceActive', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceKitchen', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceRow', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('timing', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'MenuOutlet',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isAvailable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('menuItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('pricePaise', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('sourceRate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('stationId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuItem',
        constraint: 'MenuItem_companyId_sourceRow_key',
        columns: ['companyId', 'sourceRow'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuItem',
        constraint: 'MenuItem_id_companyId_key',
        columns: ['id', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuOutlet',
        constraint: 'MenuOutlet_menuItemId_outletId_key',
        columns: ['menuItemId', 'outletId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Station',
        constraint: 'Station_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_companyId_category_idx_767eb7a5',
        columns: ['companyId', 'category'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_companyId_itemCode_idx_1a0e3f50',
        columns: ['companyId', 'itemCode'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuOutlet',
        index: 'MenuOutlet_companyId_outletId_idx_3e81d2a2',
        columns: ['companyId', 'outletId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuOutlet',
        index: 'MenuOutlet_companyId_stationId_idx_769e80da',
        columns: ['companyId', 'stationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuOutlet',
        index: 'MenuOutlet_menuItemId_companyId_idx_3e167986',
        columns: ['menuItemId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuOutlet',
        index: 'MenuOutlet_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuOutlet',
        index: 'MenuOutlet_stationId_outletId_companyId_idx_c2126f77',
        columns: ['stationId', 'outletId', 'companyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuItem',
        foreignKey: {
          name: 'MenuItem_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'Company', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuOutlet',
        foreignKey: {
          name: 'MenuOutlet_menuItemId_companyId_fkey',
          columns: ['menuItemId', 'companyId'],
          references: { schema: 'public', table: 'MenuItem', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuOutlet',
        foreignKey: {
          name: 'MenuOutlet_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuOutlet',
        foreignKey: {
          name: 'MenuOutlet_stationId_outletId_companyId_fkey',
          columns: ['stationId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'Station',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
