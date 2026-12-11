import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { catalogEntities, people } from './entities'
import { countries } from './taxonomy'
import { sourceRecords } from './sources'

export const videos = pgTable('videos', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  sourceRecordId: uuid('source_record_id').references(() => sourceRecords.id, { onDelete: 'set null' }),
  key: text('key').notNull(),
  site: text('site').notNull(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  official: boolean('official').default(false).notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }),
}, (table) => [index('videos_entity_idx').on(table.entityId)])

export const externalLinks = pgTable('external_links', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  sourceRecordId: uuid('source_record_id').references(() => sourceRecords.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  url: text('url').notNull(),
}, (table) => [index('external_links_entity_idx').on(table.entityId)])

export const credits = pgTable('credits', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  personEntityId: uuid('person_entity_id').notNull().references(() => people.entityId, { onDelete: 'restrict' }),
  department: text('department'),
  job: text('job'),
  character: text('character'),
  creditType: text('credit_type').notNull(),
  creditOrder: integer('credit_order'),
}, (table) => [index('credits_entity_type_order_idx').on(table.entityId, table.creditType, table.creditOrder), index('credits_person_idx').on(table.personEntityId)])

export const releaseDates = pgTable('release_dates', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  countryCode: text('country_code').notNull().references(() => countries.code, { onDelete: 'restrict' }),
  releaseDate: timestamp('release_date', { withTimezone: true }).notNull(),
  certification: text('certification'),
  releaseType: text('release_type').notNull(),
  note: text('note'),
}, (table) => [index('release_dates_entity_country_idx').on(table.entityId, table.countryCode)])

export const ratings = pgTable('ratings', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  sourceRecordId: uuid('source_record_id').references(() => sourceRecords.id, { onDelete: 'set null' }),
  source: text('source').notNull(),
  value: numeric('value', { precision: 7, scale: 3 }).notNull(),
  maxValue: numeric('max_value', { precision: 7, scale: 3 }).notNull(),
  voteCount: integer('vote_count'),
}, (table) => [index('ratings_entity_source_idx').on(table.entityId, table.source)])

export const awards = pgTable('awards', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  personEntityId: uuid('person_entity_id').references(() => people.entityId, { onDelete: 'set null' }),
  name: text('name').notNull(),
  organization: text('organization').notNull(),
  category: text('category').notNull(),
  year: integer('year').notNull(),
  winner: boolean('winner').default(false).notNull(),
}, (table) => [index('awards_entity_year_idx').on(table.entityId, table.year)])

export const watchProviders = pgTable('watch_providers', {
  id: uuid('id').defaultRandom().primaryKey(),
  sourceRecordId: uuid('source_record_id').references(() => sourceRecords.id, { onDelete: 'set null' }),
  providerKey: text('provider_key').notNull().unique(),
  name: text('name').notNull(),
  logoUrl: text('logo_url'),
})

export const entityWatchProviders = pgTable('entity_watch_providers', {
  id: uuid('id').defaultRandom().primaryKey(),
  entityId: uuid('entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  providerId: uuid('provider_id').notNull().references(() => watchProviders.id, { onDelete: 'cascade' }),
  countryCode: text('country_code').notNull().references(() => countries.code, { onDelete: 'restrict' }),
  availabilityType: text('availability_type').notNull(),
  link: text('link'),
}, (table) => [index('entity_watch_providers_entity_country_idx').on(table.entityId, table.countryCode)])
