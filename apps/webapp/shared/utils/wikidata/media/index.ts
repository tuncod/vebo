import type { WikiBase, SparqlBinding, SparqlResponse } from '../client'

export type TMDBType = 'movie' | 'tv'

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
  readonly tmdbMovie: string | null
  readonly tmdbTV: string | null
  readonly imdb: string | null
  readonly elcinema: string | null
  readonly netflix: string | null
  readonly apple: string | null
  readonly rt: string | null
  readonly metacritic: string | null
  readonly letterboxd: string | null
  readonly plex: string | null
  readonly trakt: string | null
  readonly traktTV: string | null
  readonly mdl: string | null
  readonly mal: string | null
  readonly anilist: string | null
  readonly kitsu: string | null
  readonly anidb: string | null
  readonly tvmaze: string | null
  readonly tvdb: string | null
  readonly fanart: string | null
  readonly notifymoe: string | null
  readonly animeplanet: string | null
  readonly subreddit: string | null
}

type Binding = Record<string, SparqlBinding>

const PROVIDERS = {
  imdb: 'P345',
  tmdbMovie: 'P4947',
  tmdbTV: 'P4983',
  elcinema: 'P3136', // 'P3135',
  netflix: 'P1874',
  apple: 'P9751', // not sure yet if it includes movies 
  rt: 'P1258',
  metacritic: 'P1712',
  letterboxd: 'P6127',
  plex: 'P11460',
  trakt: 'P12492',
  traktTV: 'P8013',
  mdl: 'P4086',
  mal: 'P4087',
  anilist: 'P8729',
  kitsu: 'P7434',
  notifymoe: 'P12427',
  animeplanet: 'P1985',
  anidb: 'P5646',
  tvmaze: 'P5032',
  tvdb: 'P2603',
  fanart: 'P4803',
  subreddit: 'P3984',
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
      return { ...lookup, id: normalizeTMDBId(lookup.id) }

    case 'imdb':
      return { ...lookup, id: normalizeIMDbId(lookup.id) }
  }
}

const getLookupKey = (lookup: LookupId): string => {
  return lookup.provider === 'tmdb'
    ? `tmdb:${lookup.type}:${lookup.id}`
    : `imdb:${lookup.id}`
}

const values = (ids: readonly string[]): string => {
  return ids.map(id => `      "${id}"`).join('\n')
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
    BIND("${type}" AS ?lookupType)
    BIND(?tmdb AS ?lookupTmdb)
  }`
}

const buildIMDbBranch = (ids: readonly string[]): string => `
  {
    VALUES ?imdb {
${values(ids)}
    }

    ?entity wdt:P345 ?imdb.


  }
`

/**
 * Build a query for TMDB and/or IMDb identifiers.
 */
export const findManyByIds = (input: readonly LookupId[]): string => {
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

  const movieIds = lookups
    .filter((item): item is Extract<LookupId, { provider: 'tmdb' }> =>
      item.provider === 'tmdb' && item.type === 'movie',
    )
    .map(item => String(item.id))

  const tvIds = lookups
    .filter((item): item is Extract<LookupId, { provider: 'tmdb' }> =>
      item.provider === 'tmdb' && item.type === 'tv',
    )
    .map(item => String(item.id))

  const imdbIds = lookups
    .filter((item): item is Extract<LookupId, { provider: 'imdb' }> =>
      item.provider === 'imdb',
    )
    .map(item => item.id)

  const branches: string[] = []

  if (movieIds.length) branches.push(buildTMDBBranch(movieIds, 'movie'))
  if (tvIds.length) branches.push(buildTMDBBranch(tvIds, 'tv'))
  if (imdbIds.length) branches.push(buildIMDbBranch(imdbIds))

  const providerFields = Object.entries(PROVIDERS)
    .map(([name, property]) => `  OPTIONAL { ?entity wdt:${property} ?${name}. }`)
    .join('\n')

  return `
SELECT DISTINCT
  ?entity
  ?type
  ?tmdb
  ?imdb
${Object.keys(PROVIDERS).map(name => `  ?${name}`).join('\n')}
WHERE {
  ${branches.join('\nUNION\n')}

  ${providerFields}

  BIND(
    IF(BOUND(?lookupType), ?lookupType,
      IF(BOUND(?tmdbMovie) && !BOUND(?tmdbTV), "movie",
        IF(BOUND(?tmdbTV) && !BOUND(?tmdbMovie), "tv", "unknown")
      )
    ) AS ?type
  )

  BIND(
    IF(BOUND(?lookupTmdb), ?lookupTmdb,
      IF(BOUND(?tmdbMovie) && !BOUND(?tmdbTV), ?tmdbMovie,
        IF(BOUND(?tmdbTV) && !BOUND(?tmdbMovie), ?tmdbTV, "")
      )
    ) AS ?tmdb
  )
}
`
}

const getValue = (binding: Binding, key: string): string | null => {
  return binding[key]?.value?.trim() || null
}

const getQID = (uri: string | null): string | null => {
  return uri?.match(/\/entity\/(Q\d+)$/)?.[1] ?? null
}

const getType = (value: string | null): TMDBType | null => {
  return value === 'movie' || value === 'tv' ? value : null
}

const parseBinding = (binding: Binding): WikidataIds | null => {
  const wikidata = getQID(getValue(binding, 'entity'))

  if (!wikidata) return null

  return {
    wikidata,
    type: getType(getValue(binding, 'type')),
    tmdb: getValue(binding, 'tmdb'),
    tmdbMovie: getValue(binding, 'tmdbMovie'),
    tmdbTV: getValue(binding, 'tmdbTV'),
    imdb: getValue(binding, 'imdb'),
    elcinema: getValue(binding, 'elcinema'),
    netflix: getValue(binding, 'netflix'),
    apple: getValue(binding, 'apple'),
    rt: getValue(binding, 'rt'),
    metacritic: getValue(binding, 'metacritic'),
    letterboxd: getValue(binding, 'letterboxd'),
    plex: getValue(binding, 'plex'),
    trakt: getValue(binding, 'trakt'),
    traktTV: getValue(binding, 'traktTV'),
    mdl: getValue(binding, 'mdl'),
    mal: getValue(binding, 'mal'),
    anilist: getValue(binding, 'anilist'),
    kitsu: getValue(binding, 'kitsu'),
    notifymoe: getValue(binding, 'notifymoe'),
    animeplanet: getValue(binding, 'animeplanet'),
    anidb: getValue(binding, 'anidb'),
    tvmaze: getValue(binding, 'tvmaze'),
    tvdb: getValue(binding, 'tvdb'),
    fanart: getValue(binding, 'fanart'),
    subreddit: getValue(binding, 'subreddit'),
  }
}

/**
 * Parse and deduplicate SPARQL results.
 */
export const parseWikidataIds = (
  response: SparqlResponse<Binding>,
): WikidataIds[] => {
  const records = new Map<string, WikidataIds>()

  for (const binding of response.results.bindings) {
    const record = parseBinding(binding)

    if (!record) continue

    const key = record.wikidata
    const existing = records.get(key)

    if (!existing) {
      records.set(key, record)
      continue
    }

    const merged = { ...existing }

    for (const field of Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[]) {
      const current = existing[field]
      const incoming = record[field]

      if (current && incoming && current !== incoming) {
        // Conflicting mappings are not silently overwritten.
        continue
      }

      merged[field] = current ?? incoming
    }

    merged.tmdb = existing.tmdb ?? record.tmdb
    merged.imdb = existing.imdb ?? record.imdb
    merged.type = existing.type ?? record.type

    records.set(key, merged)
  }

  return [...records.values()]
}

/**
 * Build, execute and parse a multi-provider lookup.
 */
export const resolveMany = async (
  client: WikiBase,
  ids: readonly LookupId[],
): Promise<WikidataIds[]> => {
  const query = findManyByIds(ids)
  const response = await client.query<Binding>(query)

  return parseWikidataIds(response)
}

/**
 * TMDB-only convenience wrapper.
 */
export const findManyByTMDB = (
  ids: readonly { readonly id: string | number; readonly type: TMDBType }[],
): string => {
  return findManyByIds(
    ids.map(item => ({ provider: 'tmdb', ...item })),
  )
}
