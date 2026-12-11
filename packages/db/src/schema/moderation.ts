import {
  index,
  jsonb,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { contributors } from './contributors'
import { catalogEntities } from './entities'
import { editStatusEnum, moderationActionEnum } from './enums'

export const edits = pgTable(
  'edits',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => catalogEntities.id, { onDelete: 'cascade' }),
    contributorId: uuid('contributor_id')
      .notNull()
      .references(() => contributors.id, { onDelete: 'restrict' }),
    status: editStatusEnum('status').default('pending').notNull(),
    summary: text('summary').notNull(),
    proposedChanges: jsonb('proposed_changes').notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewedByContributorId: uuid('reviewed_by_contributor_id').references(
      () => contributors.id,
      { onDelete: 'set null' },
    ),
    reviewNote: text('review_note'),
  },
  (table) => [
    index('edits_entity_status_idx').on(table.entityId, table.status),
    index('edits_contributor_idx').on(table.contributorId),
  ],
)

export const moderationEvents = pgTable(
  'moderation_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    editId: uuid('edit_id')
      .notNull()
      .references(() => edits.id, { onDelete: 'cascade' }),
    actorContributorId: uuid('actor_contributor_id').references(
      () => contributors.id,
      { onDelete: 'set null' },
    ),
    action: moderationActionEnum('action').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('moderation_events_edit_created_idx').on(table.editId, table.createdAt)],
)

export const entityRevisions = pgTable(
  'entity_revisions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => catalogEntities.id, { onDelete: 'cascade' }),
    revision: integer('revision').notNull(),
    snapshot: jsonb('snapshot').notNull(),
    editId: uuid('edit_id').references(() => edits.id, {
      onDelete: 'set null',
    }),
    createdByContributorId: uuid('created_by_contributor_id').references(
      () => contributors.id,
      { onDelete: 'set null' },
    ),
    restoredFromRevisionId: uuid('restored_from_revision_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('entity_revisions_entity_revision_unique').on(
      table.entityId,
      table.revision,
    ),
    index('entity_revisions_entity_created_idx').on(table.entityId, table.createdAt),
  ],
)
