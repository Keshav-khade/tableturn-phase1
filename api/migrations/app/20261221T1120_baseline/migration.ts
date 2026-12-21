#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/ec3255caab4a0b02751be8d13b7facef2e16d4b6385823d5dee564ed9e936fe9/contract';
import endContract from '../../snapshots/ec3255caab4a0b02751be8d13b7facef2e16d4b6385823d5dee564ed9e936fe9/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Company',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Outlet',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Staff',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'StaffOutlet',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('staffId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Station',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('stationKeyHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Company',
        constraint: 'Company_slug_key',
        columns: ['slug'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Outlet',
        constraint: 'Outlet_companyId_code_key',
        columns: ['companyId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Outlet',
        constraint: 'Outlet_id_companyId_key',
        columns: ['id', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Staff',
        constraint: 'Staff_companyId_email_key',
        columns: ['companyId', 'email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Staff',
        constraint: 'Staff_id_companyId_key',
        columns: ['id', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'StaffOutlet',
        constraint: 'StaffOutlet_staffId_outletId_key',
        columns: ['staffId', 'outletId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Station',
        constraint: 'Station_outletId_name_key',
        columns: ['outletId', 'name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Company',
        index: 'Company_name_idx_ce87e6ba',
        columns: ['name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Outlet',
        index: 'Outlet_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Staff',
        index: 'Staff_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StaffOutlet',
        index: 'StaffOutlet_companyId_outletId_idx_3e81d2a2',
        columns: ['companyId', 'outletId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StaffOutlet',
        index: 'StaffOutlet_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StaffOutlet',
        index: 'StaffOutlet_staffId_companyId_idx_609682c9',
        columns: ['staffId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Station',
        index: 'Station_companyId_outletId_idx_3e81d2a2',
        columns: ['companyId', 'outletId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Station',
        index: 'Station_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Outlet',
        foreignKey: {
          name: 'Outlet_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'Company', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Staff',
        foreignKey: {
          name: 'Staff_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'Company', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StaffOutlet',
        foreignKey: {
          name: 'StaffOutlet_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StaffOutlet',
        foreignKey: {
          name: 'StaffOutlet_staffId_companyId_fkey',
          columns: ['staffId', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Station',
        foreignKey: {
          name: 'Station_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
