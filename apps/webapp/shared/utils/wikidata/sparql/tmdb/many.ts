export type TMDBType = 'movie' | 'tv'

export type ExternalProvider =
  | 'tmdb'
  | 'imdb'

export type LookupId =
  | {
      readonly provider: 'tmdb'
      readonly id: string | number
      readonly type: TMDBType
    }
  | {
      readonly provider: 'imdb'
      readonly id: string
    }

export interface WikidataIds {
  readonly wikidata: string
  readonly type: TMDBType | null

  readonly tmdb: string | null
  readonly imdb: string | null
  readonly elcinema: string | null
  readonly netflix: string | null
  readonly rt: string | null
  readonly metacritic: string | null
  readonly trakt: string | null
  readonly mdl: string | null
  readonly mal: string | null
  readonly anilist: string | null
  readonly kitsu: string | null
  readonly anidb: string | null
  readonly tvmaze: string | null
  readonly tvdb: string | null
  readonly fanart: string | null
}

const EXTERNAL_IDS = {
  elcinema: 'P3135',
  netflix: 'P1874',
  rt: 'P1258',
  metacritic: 'P1712',
  trakt: 'P6612',
  mdl: 'P4086',
  mal: 'P4087',
  anilist: 'P8729',
  kitsu: 'P7434',
  anidb: 'P5646',
  tvmaze: 'P5032',
  tvdb: 'P2603',
  fanart: 'P4803',
} as const

const normalizeTMDBId = (id: string | number): string => {
  const value = String(id).trim()

  if (!/^\d+$/.test(value)) {
    throw new TypeError(`Invalid TMDB ID: ${value}`)
  }

  const numeric = Number(value)

  if (!Number.isSafeInteger(numeric) || numeric <= 0) {
    throw new RangeError(`Invalid TMDB ID: ${value}`)
  }

  return String(numeric)
}

const normalizeIMDbId = (id: string): string => {
  const value = id.trim().toLowerCase()

  if (!/^tt\d+$/.test(value)) {
    throw new TypeError(`Invalid IMDb ID: ${id}`)
  }

  return value
}

const normalizeLookup = (lookup: LookupId): LookupId => {
  switch (lookup.provider) {
    case 'tmdb':
      return {
        ...lookup,
        id: normalizeTMDBId(lookup.id),
      }

    case 'imdb':
      return {
        ...lookup,
        id: normalizeIMDbId(lookup.id),
      }
  }
}

const getLookupKey = (lookup: LookupId): string => {
  return lookup.provider === 'tmdb'
    ? `tmdb:${lookup.type}:${lookup.id}`
    : `imdb:${lookup.id}`
}

const values = (ids: readonly string[]): string => {
  return ids.map(id => `    "${id}"`).join('\n')
}

const buildTMDBBranch = (
  ids: readonly string[],
  type: TMDBType,
): string => {
  const property = type === 'movie' ? 'P4947' : 'P4983'

  return `
  {
    VALUES ?tmdb {
${values(ids)}
    }

    ?entity wdt:${property} ?tmdb.

    BIND("${type}" AS ?type)
  }`
}

const buildIMDbBranch = (ids: readonly string[]): string => `
  {
    VALUES ?imdb {
${values(ids)}
    }

    ?entity wdt:P345 ?imdb.

    OPTIONAL { ?entity wdt:P4947 ?movieTmdb. }
    OPTIONAL { ?entity wdt:P4983 ?tvTmdb. }

    BIND(COALESCE(?movieTmdb, ?tvTmdb) AS ?tmdb)

    BIND(
      IF(
        BOUND(?movieTmdb),
        "movie",
        IF(BOUND(?tvTmdb), "tv", 1 / 0)
      )
      AS ?type
    )
  }
`

/**
 * Build a SPARQL query to resolve IDs from TMDB or IMDb.
 */
export const findManyByIds = (
  input: readonly LookupId[],
): string => {
  const lookups = [
    ...new Map(
      input
        .map(normalizeLookup)
        .map(item => [getLookupKey(item), item]),
    ).values(),
  ]

  if (!lookups.length) {
    throw new RangeError('At least one lookup ID is required')
  }

  const tmdbMovies = lookups
    .filter(
      (item): item is Extract<LookupId, { provider: 'tmdb' }> =>
        item.provider === 'tmdb' && item.type === 'movie',
    )
    .map(item => String(item.id))

  const tmdbTV = lookups
    .filter(
      (item): item is Extract<LookupId, { provider: 'tmdb' }> =>
        item.provider === 'tmdb' && item.type === 'tv',
    )
    .map(item => String(item.id))

  const imdb = lookups
    .filter(
      (item): item is Extract<LookupId, { provider: 'imdb' }> =>
        item.provider === 'imdb',
    )
    .map(item => item.id)

  const branches: string[] = []

  if (tmdbMovies.length) {
    branches.push(buildTMDBBranch(tmdbMovies, 'movie'))
  }

  if (tmdbTV.length) {
    branches.push(buildTMDBBranch(tmdbTV, 'tv'))
  }

  if (imdb.length) {
    branches.push(buildIMDbBranch(imdb))
  }

  const externalIds = Object.entries(EXTERNAL_IDS)
    .map(([name, property]) =>
      `  OPTIONAL { ?entity wdt:${property} ?${name}. }`,
    )
    .join('\n')

  return `
SELECT DISTINCT
  ?entity
  ?type
  ?tmdb
  ?imdb
${Object.keys(EXTERNAL_IDS).map(name => `  ?${name}`).join('\n')}
WHERE {
  ${branches.join('\nUNION\n')}

${externalIds}
}
`
}

/**
 * Backwards-compatible TMDB-only helper.
 */
export const findManyByTMDB = (
  ids: readonly {
    readonly id: string | number
    readonly type: TMDBType
  }[],
): string => {
  return findManyByIds(
    ids.map(item => ({
      provider: 'tmdb',
      ...item,
    })),
  )
}
