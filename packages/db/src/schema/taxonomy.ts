import {
  index,
  pgTable,
  primaryKey,
  text,
  uuid,
} from 'drizzle-orm/pg-core'
import { catalogEntities } from './entities'

export const countries = pgTable('countries', {
  code: text('code').primaryKey(),
  name: text('name').notNull(),
  flag: text('flag'),
})

export const genres = pgTable('genres', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
})

export const keywords = pgTable('keywords', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
})

export const entityGenres = pgTable(
  'entity_genres',
  {
    entityId: uuid('entity_id')
      .notNull()
      .references(() => catalogEntities.id, { onDelete: 'cascade' }),
    genreId: uuid('genre_id')
      .notNull()
      .references(() => genres.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.entityId, table.genreId] }),
    index('entity_genres_genre_idx').on(table.genreId),
  ],
)

export const entityCountries = pgTable(
  'entity_countries',
  {
    entityId: uuid('entity_id')
      .notNull()
      .references(() => catalogEntities.id, { onDelete: 'cascade' }),
    countryCode: text('country_code')
      .notNull()
      .references(() => countries.code, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({ columns: [table.entityId, table.countryCode] }),
    index('entity_countries_country_idx').on(table.countryCode),
  ],
)

export const entityKeywords = pgTable(
  'entity_keywords',
  {
    entityId: uuid('entity_id')
      .notNull()
      .references(() => catalogEntities.id, { onDelete: 'cascade' }),
    keywordId: uuid('keyword_id')
      .notNull()
      .references(() => keywords.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.entityId, table.keywordId] }),
    index('entity_keywords_keyword_idx').on(table.keywordId),
  ],
)
