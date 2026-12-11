import {
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { contributors } from './contributors'
import { entityTypeEnum, mediaTypeEnum } from './enums'

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}

export const catalogEntities = pgTable('catalog_entities', {
  id: uuid('id').defaultRandom().primaryKey(),
  type: entityTypeEnum('type').notNull(),
  slug: text('slug').unique(),
  createdByContributorId: uuid('created_by_contributor_id').references(() => contributors.id, { onDelete: 'set null' }),
  ...timestamps,
}, (table) => [index('catalog_entities_type_idx').on(table.type)])

export const mediaItems = pgTable('media_items', {
  entityId: uuid('entity_id').primaryKey().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  type: mediaTypeEnum('type').notNull(),
  originalLanguage: text('original_language'),
  homepage: text('homepage'),
  status: text('status'),
  popularity: numeric('popularity', { precision: 12, scale: 4 }),
  voteAverage: numeric('vote_average', { precision: 5, scale: 2 }),
  voteCount: integer('vote_count'),
})

export const movieDetails = pgTable('movie_details', {
  entityId: uuid('entity_id').primaryKey().references(() => mediaItems.entityId, { onDelete: 'cascade' }),
  runtime: integer('runtime'),
  budget: numeric('budget', { precision: 18, scale: 2 }),
  revenue: numeric('revenue', { precision: 18, scale: 2 }),
  collectionEntityId: uuid('collection_entity_id').references(() => catalogEntities.id, { onDelete: 'set null' }),
})

export const tvDetails = pgTable('tv_details', {
  entityId: uuid('entity_id').primaryKey().references(() => mediaItems.entityId, { onDelete: 'cascade' }),
  firstAirDate: timestamp('first_air_date', { mode: 'date' }),
  lastAirDate: timestamp('last_air_date', { mode: 'date' }),
  numberOfSeasons: integer('number_of_seasons'),
  numberOfEpisodes: integer('number_of_episodes'),
  episodeRuntime: integer('episode_runtime').array(),
})

export const seasons = pgTable('seasons', {
  entityId: uuid('entity_id').primaryKey().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  showEntityId: uuid('show_entity_id').notNull().references(() => mediaItems.entityId, { onDelete: 'cascade' }),
  seasonNumber: integer('season_number').notNull(),
  episodeCount: integer('episode_count'),
  airDate: timestamp('air_date', { mode: 'date' }),
}, (table) => [index('seasons_show_number_idx').on(table.showEntityId, table.seasonNumber)])

export const episodes = pgTable('episodes', {
  entityId: uuid('entity_id').primaryKey().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  seasonEntityId: uuid('season_entity_id').notNull().references(() => seasons.entityId, { onDelete: 'cascade' }),
  episodeNumber: integer('episode_number').notNull(),
  runtime: integer('runtime'),
  airDate: timestamp('air_date', { mode: 'date' }),
  voteAverage: numeric('vote_average', { precision: 5, scale: 2 }),
}, (table) => [index('episodes_season_number_idx').on(table.seasonEntityId, table.episodeNumber)])

export const people = pgTable('people', {
  entityId: uuid('entity_id').primaryKey().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  gender: text('gender'),
  birthday: timestamp('birthday', { mode: 'date' }),
  deathday: timestamp('deathday', { mode: 'date' }),
  placeOfBirth: text('place_of_birth'),
  knownForDepartment: text('known_for_department'),
  pronouns: text('pronouns'),
})

export const companies = pgTable('companies', {
  entityId: uuid('entity_id').primaryKey().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  countryCode: text('country_code'),
  homepage: text('homepage'),
})

export const collections = pgTable('collections', {
  entityId: uuid('entity_id').primaryKey().references(() => catalogEntities.id, { onDelete: 'cascade' }),
})

export const animeDetails = pgTable('anime_details', {
  entityId: uuid('entity_id').primaryKey().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  animeType: text('anime_type'),
  season: text('season'),
  year: integer('year'),
  episodeCount: integer('episode_count'),
  durationMinutes: integer('duration_minutes'),
  score: numeric('score', { precision: 5, scale: 2 }),
  rating: text('rating'),
  source: text('source'),
})

export const entityRelations = pgTable('entity_relations', {
  id: uuid('id').defaultRandom().primaryKey(),
  sourceEntityId: uuid('source_entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  targetEntityId: uuid('target_entity_id').notNull().references(() => catalogEntities.id, { onDelete: 'cascade' }),
  relationType: text('relation_type').notNull(),
}, (table) => [index('entity_relations_source_idx').on(table.sourceEntityId), index('entity_relations_target_idx').on(table.targetEntityId)])

export const collectionParts = pgTable('collection_parts', {
  collectionEntityId: uuid('collection_entity_id').notNull().references(() => collections.entityId, { onDelete: 'cascade' }),
  mediaEntityId: uuid('media_entity_id').notNull().references(() => mediaItems.entityId, { onDelete: 'cascade' }),
  position: integer('position').default(0).notNull(),
}, (table) => [index('collection_parts_collection_idx').on(table.collectionEntityId)])
