import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { catalogEntities } from './entities'
import { sourceKindEnum } from './enums'

export const sourceProviders = pgTable('source_providers', {
  id: uuid('id').defaultRandom().primaryKey(),
  key: text('key').notNull().unique(),
  name: text('name').notNull(),
  kind: sourceKindEnum('kind').notNull(),
  homepage: text('homepage'),
  termsUrl: text('terms_url'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const sourceRecords = pgTable(
  'source_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sourceId: uuid('source_id')
      .notNull()
      .references(() => sourceProviders.id, { onDelete: 'restrict' }),
    entityId: uuid('entity_id').references(() => catalogEntities.id, {
      onDelete: 'set null',
    }),
    externalId: text('external_id'),
    sourceUrl: text('source_url'),
    rawPayload: jsonb('raw_payload'),
    fetchedAt: timestamp('fetched_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('source_records_entity_idx').on(table.entityId),
    uniqueIndex('source_records_source_external_unique').on(
      table.sourceId,
      table.externalId,
    ),
  ],
)
