#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/ec3255caab4a0b02751be8d13b7facef2e16d4b6385823d5dee564ed9e936fe9/contract';
import startContract from '../../snapshots/ec3255caab4a0b02751be8d13b7facef2e16d4b6385823d5dee564ed9e936fe9/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f45ac6bca390e8c03f76eed37da46e76ad8f93c73eb7379f9ed29073befea8fc/contract';
import endContract from '../../snapshots/f45ac6bca390e8c03f76eed37da46e76ad8f93c73eb7379f9ed29073befea8fc/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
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
      this.dropConstraint({
        schema: 'public',
        table: 'StaffOutlet',
        constraint: 'StaffOutlet_staffId_outletId_key',
      }),
      this.createTable({
        schema: 'public',
        table: 'AddOn',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('menuItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pricePaise', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'BusinessDay',
        columns: [
          col('businessDate', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('closedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('closedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lastToken', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('summaryJson', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ComboPart',
        columns: [
          col('comboItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('partItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'DiningTable',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('label', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('qrTokenHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ItemDayStock',
        columns: [
          col('businessDate', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('limitQty', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletMenuItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('soldQty', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'KitchenTicket',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('orderId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('readyAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('recalled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('stationId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'KitchenTicket_status_check_46b9346a',
            sql`"status" IN ('OPEN', 'READY', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'KitchenTicketLine',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('orderItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('shortName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ticketId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'MenuCategory',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('targetMinutes', 'int4', {
            notNull: true,
            default: lit(8),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'MenuImport',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('fileHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fileName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('reportJson', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'MenuItem',
        columns: [
          col('categoryId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('gstRateBp', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isCombo', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('shortName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Order',
        columns: [
          col('businessDate', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('cancelNote', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('cancelReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('cancelledById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('clientRequestId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('confirmedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isLateEntry', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('paperSlipNo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paymentMode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('readyAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('source', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PLACED'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('tableSessionId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('tokenNumber', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('totalPaise', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Order_cancelReason_check_3a74a96e',
            sql`"cancelReason" IN ('GUEST_CHANGED_MIND', 'WRONG_ENTRY', 'ITEM_NOT_AVAILABLE', 'DELAY', 'OTHER')`,
          ),
          checkExpression(
            'Order_paymentMode_check_3c2cff45',
            sql`"paymentMode" IN ('CASH', 'UPI', 'CARD')`,
          ),
          checkExpression(
            'Order_source_check_853e7caa',
            sql`"source" IN ('TABLE_QR', 'COUNTER', 'CAPTAIN')`,
          ),
          checkExpression(
            'Order_status_check_ba41d81f',
            sql`"status" IN ('PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'OrderItem',
        columns: [
          col('cancelNote', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('cancelReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('cancelledAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('cancelledById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('gstRateBp', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('itemName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('orderId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletMenuItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('unitPricePaise', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'OrderItem_cancelReason_check_3a74a96e',
            sql`"cancelReason" IN ('GUEST_CHANGED_MIND', 'WRONG_ENTRY', 'ITEM_NOT_AVAILABLE', 'DELAY', 'OTHER')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'OrderItemAddOn',
        columns: [
          col('addOnId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('orderItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('pricePaise', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'OutletMenuItem',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('dailyLimit', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('isAvailable', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('menuItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('pricePaise', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('stationId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'OutletMenuItemSlot',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletMenuItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('slot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'OutletMenuItemSlot_slot_check_edd69a35',
            sql`"slot" IN ('BREAKFAST', 'LUNCH', 'EVENING', 'DINNER')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'OutletSlot',
        columns: [
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('endMin', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('slot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('startMin', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'OutletSlot_slot_check_edd69a35',
            sql`"slot" IN ('BREAKFAST', 'LUNCH', 'EVENING', 'DINNER')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'SoldOutEvent',
        columns: [
          col('businessDate', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('markedById', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outletMenuItemId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('slot', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('undoneAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'SoldOutEvent_slot_check_edd69a35',
            sql`"slot" IN ('BREAKFAST', 'LUNCH', 'EVENING', 'DINNER')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'TableSession',
        columns: [
          col('closedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('closedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('companyId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('openKey', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('outletId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('tableId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Outlet',
        column: col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Outlet',
        column: col('gstin', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Outlet',
        column: col('isActive', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Outlet',
        column: col('qrNeedsCaptain', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Staff',
        column: col('failedLoginCount', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Staff',
        column: col('lockedUntil', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Staff',
        column: col('tokenVersion', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Station',
        column: col('keyVersion', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'AddOn',
        constraint: 'AddOn_id_companyId_key',
        columns: ['id', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AddOn',
        constraint: 'AddOn_menuItemId_name_key',
        columns: ['menuItemId', 'name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'BusinessDay',
        constraint: 'BusinessDay_outletId_businessDate_key',
        columns: ['outletId', 'businessDate'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ComboPart',
        constraint: 'ComboPart_comboItemId_partItemId_key',
        columns: ['comboItemId', 'partItemId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DiningTable',
        constraint: 'DiningTable_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DiningTable',
        constraint: 'DiningTable_outletId_label_key',
        columns: ['outletId', 'label'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DiningTable',
        constraint: 'DiningTable_qrTokenHash_key',
        columns: ['qrTokenHash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ItemDayStock',
        constraint: 'ItemDayStock_outletMenuItemId_businessDate_key',
        columns: ['outletMenuItemId', 'businessDate'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'KitchenTicket',
        constraint: 'KitchenTicket_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'KitchenTicket',
        constraint: 'KitchenTicket_orderId_stationId_key',
        columns: ['orderId', 'stationId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuCategory',
        constraint: 'MenuCategory_companyId_name_key',
        columns: ['companyId', 'name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuCategory',
        constraint: 'MenuCategory_id_companyId_key',
        columns: ['id', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuItem',
        constraint: 'MenuItem_companyId_code_key',
        columns: ['companyId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuItem',
        constraint: 'MenuItem_id_companyId_key',
        columns: ['id', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Order',
        constraint: 'Order_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Order',
        constraint: 'Order_outletId_businessDate_paperSlipNo_key',
        columns: ['outletId', 'businessDate', 'paperSlipNo'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Order',
        constraint: 'Order_outletId_businessDate_tokenNumber_key',
        columns: ['outletId', 'businessDate', 'tokenNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Order',
        constraint: 'Order_outletId_clientRequestId_key',
        columns: ['outletId', 'clientRequestId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'OrderItem',
        constraint: 'OrderItem_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'OrderItemAddOn',
        constraint: 'OrderItemAddOn_orderItemId_addOnId_key',
        columns: ['orderItemId', 'addOnId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'OutletMenuItem',
        constraint: 'OutletMenuItem_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'OutletMenuItem',
        constraint: 'OutletMenuItem_outletId_menuItemId_key',
        columns: ['outletId', 'menuItemId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'OutletMenuItemSlot',
        constraint: 'OutletMenuItemSlot_outletMenuItemId_slot_key',
        columns: ['outletMenuItemId', 'slot'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'OutletSlot',
        constraint: 'OutletSlot_outletId_slot_key',
        columns: ['outletId', 'slot'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Staff',
        constraint: 'Staff_role_check_f40785a4',
        expression: sql`"role" IN ('ADMIN', 'OUTLET_MANAGER', 'CASHIER', 'CAPTAIN', 'KITCHEN_STATION', 'HEAD_CHEF', 'VIEWER')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'StaffOutlet',
        constraint: 'StaffOutlet_staffId_key',
        columns: ['staffId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Station',
        constraint: 'Station_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'TableSession',
        constraint: 'TableSession_id_outletId_companyId_key',
        columns: ['id', 'outletId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'TableSession',
        constraint: 'TableSession_openKey_key',
        columns: ['openKey'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AddOn',
        index: 'AddOn_menuItemId_companyId_idx_3e167986',
        columns: ['menuItemId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BusinessDay',
        index: 'BusinessDay_closedById_companyId_idx_211cf61d',
        columns: ['closedById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BusinessDay',
        index: 'BusinessDay_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ComboPart',
        index: 'ComboPart_comboItemId_companyId_idx_418595ea',
        columns: ['comboItemId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ComboPart',
        index: 'ComboPart_partItemId_companyId_idx_18b2a774',
        columns: ['partItemId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DiningTable',
        index: 'DiningTable_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ItemDayStock',
        index: 'ItemDayStock_outletMenuItemId_outletId_companyId_idx_ed2e4d47',
        columns: ['outletMenuItemId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicket',
        index: 'KitchenTicket_orderId_outletId_companyId_idx_a2abbae7',
        columns: ['orderId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicket',
        index: 'KitchenTicket_outletId_stationId_status_idx_e149a43d',
        columns: ['outletId', 'stationId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicket',
        index: 'KitchenTicket_stationId_outletId_companyId_idx_c2126f77',
        columns: ['stationId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicketLine',
        index: 'KitchenTicketLine_orderItemId_outletId_companyId_idx_9311992f',
        columns: ['orderItemId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicketLine',
        index: 'KitchenTicketLine_ticketId_idx_2fe526c3',
        columns: ['ticketId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'KitchenTicketLine',
        index: 'KitchenTicketLine_ticketId_outletId_companyId_idx_4b89d115',
        columns: ['ticketId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuCategory',
        index: 'MenuCategory_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuImport',
        index: 'MenuImport_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuImport',
        index: 'MenuImport_createdById_companyId_idx_e0bfe1e0',
        columns: ['createdById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_categoryId_companyId_idx_31a897bc',
        columns: ['categoryId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuItem',
        index: 'MenuItem_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Order',
        index: 'Order_cancelledById_companyId_idx_722d0328',
        columns: ['cancelledById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Order',
        index: 'Order_companyId_outletId_businessDate_idx_f954dffa',
        columns: ['companyId', 'outletId', 'businessDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Order',
        index: 'Order_confirmedById_companyId_idx_19801315',
        columns: ['confirmedById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Order',
        index: 'Order_createdById_companyId_idx_e0bfe1e0',
        columns: ['createdById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Order',
        index: 'Order_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Order',
        index: 'Order_tableSessionId_outletId_companyId_idx_1b48803e',
        columns: ['tableSessionId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItem',
        index: 'OrderItem_cancelledById_companyId_idx_722d0328',
        columns: ['cancelledById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItem',
        index: 'OrderItem_orderId_idx_d284871b',
        columns: ['orderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItem',
        index: 'OrderItem_orderId_outletId_companyId_idx_a2abbae7',
        columns: ['orderId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItem',
        index: 'OrderItem_outletMenuItemId_outletId_companyId_idx_ed2e4d47',
        columns: ['outletMenuItemId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItemAddOn',
        index: 'OrderItemAddOn_addOnId_companyId_idx_2640188f',
        columns: ['addOnId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OrderItemAddOn',
        index: 'OrderItemAddOn_orderItemId_outletId_companyId_idx_9311992f',
        columns: ['orderItemId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OutletMenuItem',
        index: 'OutletMenuItem_menuItemId_companyId_idx_3e167986',
        columns: ['menuItemId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OutletMenuItem',
        index: 'OutletMenuItem_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OutletMenuItem',
        index: 'OutletMenuItem_stationId_idx_0626a60c',
        columns: ['stationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OutletMenuItem',
        index: 'OutletMenuItem_stationId_outletId_companyId_idx_c2126f77',
        columns: ['stationId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OutletMenuItemSlot',
        index: 'OutletMenuItemSlot_outletMenuItemId_outletId_companyId_ed2e4d47',
        columns: ['outletMenuItemId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'OutletSlot',
        index: 'OutletSlot_outletId_companyId_idx_914b2b3a',
        columns: ['outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SoldOutEvent',
        index: 'SoldOutEvent_markedById_companyId_idx_97934a48',
        columns: ['markedById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SoldOutEvent',
        index: 'SoldOutEvent_outletId_businessDate_idx_6eff038f',
        columns: ['outletId', 'businessDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SoldOutEvent',
        index: 'SoldOutEvent_outletMenuItemId_outletId_companyId_idx_ed2e4d47',
        columns: ['outletMenuItemId', 'outletId', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TableSession',
        index: 'TableSession_closedById_companyId_idx_211cf61d',
        columns: ['closedById', 'companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TableSession',
        index: 'TableSession_tableId_idx_f5c39e5c',
        columns: ['tableId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TableSession',
        index: 'TableSession_tableId_outletId_companyId_idx_776ace4f',
        columns: ['tableId', 'outletId', 'companyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AddOn',
        foreignKey: {
          name: 'AddOn_menuItemId_companyId_fkey',
          columns: ['menuItemId', 'companyId'],
          references: { schema: 'public', table: 'MenuItem', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BusinessDay',
        foreignKey: {
          name: 'BusinessDay_closedById_companyId_fkey',
          columns: ['closedById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BusinessDay',
        foreignKey: {
          name: 'BusinessDay_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ComboPart',
        foreignKey: {
          name: 'ComboPart_comboItemId_companyId_fkey',
          columns: ['comboItemId', 'companyId'],
          references: { schema: 'public', table: 'MenuItem', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ComboPart',
        foreignKey: {
          name: 'ComboPart_partItemId_companyId_fkey',
          columns: ['partItemId', 'companyId'],
          references: { schema: 'public', table: 'MenuItem', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DiningTable',
        foreignKey: {
          name: 'DiningTable_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ItemDayStock',
        foreignKey: {
          name: 'ItemDayStock_outletMenuItemId_outletId_companyId_fkey',
          columns: ['outletMenuItemId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'OutletMenuItem',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'KitchenTicket',
        foreignKey: {
          name: 'KitchenTicket_orderId_outletId_companyId_fkey',
          columns: ['orderId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'Order',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'KitchenTicket',
        foreignKey: {
          name: 'KitchenTicket_stationId_outletId_companyId_fkey',
          columns: ['stationId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'Station',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'KitchenTicketLine',
        foreignKey: {
          name: 'KitchenTicketLine_orderItemId_outletId_companyId_fkey',
          columns: ['orderItemId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'OrderItem',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'KitchenTicketLine',
        foreignKey: {
          name: 'KitchenTicketLine_ticketId_outletId_companyId_fkey',
          columns: ['ticketId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'KitchenTicket',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuCategory',
        foreignKey: {
          name: 'MenuCategory_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'Company', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuImport',
        foreignKey: {
          name: 'MenuImport_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'Company', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuImport',
        foreignKey: {
          name: 'MenuImport_createdById_companyId_fkey',
          columns: ['createdById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuItem',
        foreignKey: {
          name: 'MenuItem_categoryId_companyId_fkey',
          columns: ['categoryId', 'companyId'],
          references: { schema: 'public', table: 'MenuCategory', columns: ['id', 'companyId'] },
        },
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
        table: 'Order',
        foreignKey: {
          name: 'Order_cancelledById_companyId_fkey',
          columns: ['cancelledById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Order',
        foreignKey: {
          name: 'Order_confirmedById_companyId_fkey',
          columns: ['confirmedById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Order',
        foreignKey: {
          name: 'Order_createdById_companyId_fkey',
          columns: ['createdById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Order',
        foreignKey: {
          name: 'Order_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Order',
        foreignKey: {
          name: 'Order_tableSessionId_outletId_companyId_fkey',
          columns: ['tableSessionId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'TableSession',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrderItem',
        foreignKey: {
          name: 'OrderItem_cancelledById_companyId_fkey',
          columns: ['cancelledById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrderItem',
        foreignKey: {
          name: 'OrderItem_orderId_outletId_companyId_fkey',
          columns: ['orderId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'Order',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrderItem',
        foreignKey: {
          name: 'OrderItem_outletMenuItemId_outletId_companyId_fkey',
          columns: ['outletMenuItemId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'OutletMenuItem',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrderItemAddOn',
        foreignKey: {
          name: 'OrderItemAddOn_addOnId_companyId_fkey',
          columns: ['addOnId', 'companyId'],
          references: { schema: 'public', table: 'AddOn', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OrderItemAddOn',
        foreignKey: {
          name: 'OrderItemAddOn_orderItemId_outletId_companyId_fkey',
          columns: ['orderItemId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'OrderItem',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OutletMenuItem',
        foreignKey: {
          name: 'OutletMenuItem_menuItemId_companyId_fkey',
          columns: ['menuItemId', 'companyId'],
          references: { schema: 'public', table: 'MenuItem', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OutletMenuItem',
        foreignKey: {
          name: 'OutletMenuItem_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OutletMenuItem',
        foreignKey: {
          name: 'OutletMenuItem_stationId_outletId_companyId_fkey',
          columns: ['stationId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'Station',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OutletMenuItemSlot',
        foreignKey: {
          name: 'OutletMenuItemSlot_outletMenuItemId_outletId_companyId_fkey',
          columns: ['outletMenuItemId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'OutletMenuItem',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'OutletSlot',
        foreignKey: {
          name: 'OutletSlot_outletId_companyId_fkey',
          columns: ['outletId', 'companyId'],
          references: { schema: 'public', table: 'Outlet', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SoldOutEvent',
        foreignKey: {
          name: 'SoldOutEvent_markedById_companyId_fkey',
          columns: ['markedById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SoldOutEvent',
        foreignKey: {
          name: 'SoldOutEvent_outletMenuItemId_outletId_companyId_fkey',
          columns: ['outletMenuItemId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'OutletMenuItem',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TableSession',
        foreignKey: {
          name: 'TableSession_closedById_companyId_fkey',
          columns: ['closedById', 'companyId'],
          references: { schema: 'public', table: 'Staff', columns: ['id', 'companyId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TableSession',
        foreignKey: {
          name: 'TableSession_tableId_outletId_companyId_fkey',
          columns: ['tableId', 'outletId', 'companyId'],
          references: {
            schema: 'public',
            table: 'DiningTable',
            columns: ['id', 'outletId', 'companyId'],
          },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
