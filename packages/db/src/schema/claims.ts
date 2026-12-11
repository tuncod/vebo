import {
  index,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { contributors } from './contributors'
import { catalogEntities } from './entities'
import { claimStatusEnum } from './enums'
import { sourceRecords } from './sources'

export const fieldClaims = pgTable(
  'field_claims',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => catalogEntities.id, { onDelete: 'cascade' }),
    fieldKey: text('field_key').notNull(),
    value: jsonb('value').notNull(),
    normalizedValue: text('normalized_value'),
    sourceRecordId: uuid('source_record_id').references(
      () => sourceRecords.id,
      { onDelete: 'set null' },
    ),
    contributorId: uuid('contributor_id').references(() => contributors.id, {
      onDelete: 'set null',
    }),
    status: claimStatusEnum('status').default('pending').notNull(),
    confidence: numeric('confidence', { precision: 5, scale: 4 }),
    reviewNote: text('review_note'),
    reviewedByContributorId: uuid('reviewed_by_contributor_id').references(
      () => contributors.id,
      { onDelete: 'set null' },
    ),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('field_claims_entity_field_idx').on(table.entityId, table.fieldKey),
    index('field_claims_status_idx').on(table.status),
    index('field_claims_source_record_idx').on(table.sourceRecordId),
  ],
)

export const entityFieldSelections = pgTable(
  'entity_field_selections',
  {
    entityId: uuid('entity_id')
      .notNull()
      .references(() => catalogEntities.id, { onDelete: 'cascade' }),
    fieldKey: text('field_key').notNull(),
    claimId: uuid('claim_id')
      .notNull()
      .references(() => fieldClaims.id, { onDelete: 'restrict' }),
    selectedByContributorId: uuid('selected_by_contributor_id').references(
      () => contributors.id,
      { onDelete: 'set null' },
    ),
    selectedAt: timestamp('selected_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.entityId, table.fieldKey] }),
    index('entity_field_selections_claim_idx').on(table.claimId),
  ],
)

export const claimEvents = pgTable(
  'claim_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    claimId: uuid('claim_id')
      .notNull()
      .references(() => fieldClaims.id, { onDelete: 'cascade' }),
    actorContributorId: uuid('actor_contributor_id').references(
      () => contributors.id,
      { onDelete: 'set null' },
    ),
    previousStatus: claimStatusEnum('previous_status'),
    nextStatus: claimStatusEnum('next_status').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('claim_events_claim_created_idx').on(table.claimId, table.createdAt)],
)
