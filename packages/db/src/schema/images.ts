import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { contributors } from './contributors'
import { catalogEntities } from './entities'
import { imagePermissionEnum } from './enums'
import { sourceRecords } from './sources'

export const imageAssets = pgTable('image_assets', {
  id: uuid('id').defaultRandom().primaryKey(),
  url: text('url').notNull(),
  sourceRecordId: uuid('source_record_id').references(() => sourceRecords.id, { onDelete: 'set null' }),
  providerAssetId: text('provider_asset_id'),
  copyrightHolder: text('copyright_holder'),
  copyrightNotice: text('copyright_notice'),
  license: text('license'),
  licenseUrl: text('license_url'),
  attribution: text('attribution'),
  permission: imagePermissionEnum('permission').default('unknown').notNull(),
  width: integer('width'),
  height: integer('height'),
  mimeType: text('mime_type'),
  blurhash: text('blurhash'),
  createdByContributorId: uuid('created_by_contributor_id').references(() => contributors.id, { onDelete: 'set null' }),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('image_assets_source_record_idx').on(table.sourceRecordId)])

export const entityImages = pgTable('entity_images', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  imageAssetId: uuid('image_asset_id').notNull().references(() => imageAssets.id, { onDelete: 'restrict' }),
  role: text('role').notNull(),
  locale: text('locale'),
  isPrimary: boolean('is_primary').default(false).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('entity_images_entity_role_idx').on(table.entityId, table.role), index('entity_images_asset_idx').on(table.imageAssetId)])
