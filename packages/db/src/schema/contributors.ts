import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth'
import {
  contributorStatusEnum,
  contributorTypeEnum,
  trustLevelEnum,
} from './enums'

export const profiles = pgTable(
  'profiles',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    username: text('username').notNull(),
    displayName: text('display_name'),
    avatarUrl: text('avatar_url'),
    biography: text('biography'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [uniqueIndex('profiles_username_unique').on(table.username)],
)

export const contributors = pgTable(
  'contributors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    type: contributorTypeEnum('type').notNull(),
    status: contributorStatusEnum('status').default('active').notNull(),
    trustLevel: trustLevelEnum('trust_level').default('new').notNull(),
    displayName: text('display_name').notNull(),
    description: text('description'),
    metadata: text('metadata'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex('contributors_user_id_unique').on(table.userId),
    index('contributors_type_status_idx').on(table.type, table.status),
  ],
)
