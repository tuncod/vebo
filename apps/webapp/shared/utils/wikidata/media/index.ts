import type { WikiBase, SparqlBinding, SparqlResponse } from '../client'

export type TMDBType = 'movie' | 'tv'

export type LookupId =
  | { readonly provider: 'tmdb'; readonly id: string | number; readonly type: TMDBType }
  | { readonly provider: 'imdb'; readonly id: string }

export interface WikidataIds {
  readonly wikidata: string
  readonly relatedWikidata: readonly string[]
  readonly type: TMDBType | null
  readonly tmdb: string | null
  readonly imdb: string | null
  readonly elcinema: string | null
  readonly netflix: string | null
  readonly apple: string | null
  readonly rt: string | null
  readonly metacritic: string | null
  readonly letterboxd: string | null
  readonly plex: string | null
  readonly traktId: string | null
  readonly traktSlug: string | null
  readonly mdl: string | null
  readonly mal: string | null
  readonly malManga: string | null
  readonly ann: string | null
  readonly anilist: string | null
  readonly kitsu: string | null
  readonly notifymoe: string | null
  readonly animeplanet: string | null
  readonly anidb: string | null
  readonly tvmaze: string | null
  readonly tvdb: string | null
  readonly fanart: string | null
  readonly subreddit: string | null
}

type Binding = Record<string, SparqlBinding>
type ProviderField = Exclude<keyof WikidataIds, 'wikidata' | 'relatedWikidata' | 'type'>

const PROVIDERS = {
  imdb: 'P345',
  elcinema: 'P3136',
  netflix: 'P1874',
  rt: 'P1258',
  metacritic: 'P1712',
  letterboxd: 'P6127',
  plex: 'P11460',
  traktSlug: 'P8013',
  traktId: 'P12492',
  mdl: 'P3868',
  mal: 'P4086',
  malManga: 'P4087',
  ann: 'P1985',
  anilist: 'P8729',
  kitsu: 'P7434',
  notifymoe: 'P12427',
  animeplanet: 'P11349',
  anidb: 'P5646',
  tvmaze: 'P5032',
  tvdb: 'P2603',
  fanart: 'P4803',
  subreddit: 'P3984',
} as const satisfies Record<string, string>

const PROVIDER_FIELDS = Object.keys(PROVIDERS) as ProviderField[]
const RELATED_ENTITY_PATH = '(wdt:P179|^wdt:P179|wdt:P361|^wdt:P361)'

const normalizeTMDBId = (id: string | number): string => {
  const value = String(id).trim()
  if (!/^\d+$/.test(value)) throw new TypeError('Invalid TMDB ID: ' + value)
  const numeric = Number(value)
  if (!Number.isSafeInteger(numeric) || numeric <= 0) throw new RangeError('Invalid TMDB ID: ' + value)
  return String(numeric)
}

const normalizeIMDbId = (id: string): string => {
  const value = id.trim().toLowerCase()
  if (!/^tt\d+$/.test(value)) throw new TypeError('Invalid IMDb ID: ' + id)
  return value
}

const normalizeLookup = (lookup: LookupId): LookupId => lookup.provider === 'tmdb'
  ? { ...lookup, id: normalizeTMDBId(lookup.id) }
  : { ...lookup, id: normalizeIMDbId(lookup.id) }

const getLookupKey = (lookup: LookupId): string => lookup.provider === 'tmdb'
  ? 'tmdb:' + lookup.type + ':' + lookup.id
  : 'imdb:' + lookup.id

const values = (ids: readonly string[]): string => ids.map(id => '      "' + id + '"').join('\n')

const buildTMDBBranch = (ids: readonly string[], type: TMDBType): string => {
  const property = type === 'movie' ? 'P4947' : 'P4983'
  return [
    '  {',
    '    VALUES ?lookupTmdb {',
    values(ids),
    '    }',
    '    ?matchedEntity wdt:' + property + ' ?lookupTmdb.',
    '    BIND("' + type + '" AS ?lookupType)',
    '  }',
  ].join('\n')
}

const buildIMDbBranch = (ids: readonly string[]): string => [
  '  {',
  '    VALUES ?imdb {',
  values(ids),
  '    }',
  '    ?matchedEntity wdt:P345 ?imdb.',
  '  }',
].join('\n')

/** Resolve a primary entity and fold provider IDs from related entities into it. */
export const findManyByIds = (input: readonly LookupId[]): string => {
  const lookups = [...new Map(input.map(normalizeLookup).map(item => [getLookupKey(item), item])).values()]
  if (!lookups.length) throw new RangeError('At least one lookup ID is required')

  const movieIds = lookups.filter((item): item is Extract<LookupId, { provider: 'tmdb' }> => item.provider === 'tmdb' && item.type === 'movie').map(item => String(item.id))
  const tvIds = lookups.filter((item): item is Extract<LookupId, { provider: 'tmdb' }> => item.provider === 'tmdb' && item.type === 'tv').map(item => String(item.id))
  const imdbIds = lookups.filter((item): item is Extract<LookupId, { provider: 'imdb' }> => item.provider === 'imdb').map(item => item.id)

  const branches: string[] = []
  if (movieIds.length) branches.push(buildTMDBBranch(movieIds, 'movie'))
  if (tvIds.length) branches.push(buildTMDBBranch(tvIds, 'tv'))
  if (imdbIds.length) branches.push(buildIMDbBranch(imdbIds))

  const providerFields = Object.entries(PROVIDERS)
    .map(([name, property]) => '  OPTIONAL { ?entity wdt:' + property + ' ?' + name + '. }')
    .join('\n')

  return [
    'SELECT DISTINCT',
    '  ?matchedEntity',
    '  ?entity',
    '  ?relation',
    '  ?lookupType',
    '  ?tmdb',
    '  ?tmdbMovie',
    '  ?tmdbTV',
    '  ?apple',
    ...PROVIDER_FIELDS.map(name => '  ?' + name),
    'WHERE {',
    '  { ' + branches.join('\nUNION\n') + ' }',
    '  {',
    '    BIND(?matchedEntity AS ?entity)',
    '    BIND("match" AS ?relation)',
    '  }',
    '  UNION',
    '  {',
    '    ?entity ' + RELATED_ENTITY_PATH + ' ?matchedEntity.',
    '    BIND("related" AS ?relation)',
    '  }',
    '  OPTIONAL { ?entity wdt:P4947 ?tmdbMovie. }',
    '  OPTIONAL { ?entity wdt:P4983 ?tmdbTV. }',
    '  OPTIONAL { ?entity (wdt:P9586|wdt:P9751) ?apple. }',
    '  BIND(IF(BOUND(?lookupType) && ?lookupType = "movie", COALESCE(?tmdbMovie, ?tmdbTV), IF(BOUND(?lookupType) && ?lookupType = "tv", COALESCE(?tmdbTV, ?tmdbMovie), COALESCE(?tmdbMovie, ?tmdbTV))) AS ?tmdb)',
    providerFields,
    '}',
  ].join('\n')
}

const getValue = (binding: Binding, key: string): string | null => binding[key]?.value?.trim() || null
const getQID = (uri: string | null): string | null => uri?.match(/\/entity\/(Q\d+)$/)?.[1] ?? null
const getType = (value: string | null): TMDBType | null => value === 'movie' || value === 'tv' ? value : null

const createEmptyResult = (wikidata: string, type: TMDBType | null): WikidataIds => ({
  wikidata,
  relatedWikidata: [],
  type,
  tmdb: null,
  imdb: null,
  elcinema: null,
  netflix: null,
  apple: null,
  rt: null,
  metacritic: null,
  letterboxd: null,
  plex: null,
  traktId: null,
  traktSlug: null,
  mdl: null,
  mal: null,
  malManga: null,
  ann: null,
  anilist: null,
  kitsu: null,
  notifymoe: null,
  animeplanet: null,
  anidb: null,
  tvmaze: null,
  tvdb: null,
  fanart: null,
  subreddit: null,
})

/** Merge duplicate SPARQL rows without allowing related entities to override primary IDs. */
export const parseWikidataIds = (response: SparqlResponse<Binding>): WikidataIds[] => {
  const results = new Map<string, WikidataIds>()

  const bindings = [...response.results.bindings].sort((a, b) =>
    Number(getValue(a, 'relation') === 'related') - Number(getValue(b, 'relation') === 'related'),
  )

  for (const binding of bindings) {
    const primaryId = getQID(getValue(binding, 'matchedEntity'))
    const entityId = getQID(getValue(binding, 'entity'))
    if (!primaryId || !entityId) continue

    const isRelated = getValue(binding, 'relation') === 'related'
    const movieTmdb = getValue(binding, 'tmdbMovie')
    const tvTmdb = getValue(binding, 'tmdbTV')
    const type = getType(getValue(binding, 'lookupType'))
      ?? (movieTmdb && !tvTmdb ? 'movie' : tvTmdb && !movieTmdb ? 'tv' : null)
    const current = results.get(primaryId) ?? createEmptyResult(primaryId, type)
    const next = { ...current }

    if (isRelated && entityId !== primaryId && !current.relatedWikidata.includes(entityId)) {
      Object.assign(next, { relatedWikidata: [...current.relatedWikidata, entityId] })
    }

    if (!isRelated && !next.type && type) Object.assign(next, { type })

    const tmdb = getValue(binding, 'tmdb') ?? getValue(binding, 'tmdbMovie') ?? getValue(binding, 'tmdbTV')
    const apple = getValue(binding, 'apple')
    const candidates: Partial<Record<ProviderField | 'tmdb' | 'apple', string | null>> = {
      tmdb,
      apple,
      ...Object.fromEntries(PROVIDER_FIELDS.map(field => [field, getValue(binding, field)])),
    }

    for (const [field, value] of Object.entries(candidates)) {
      if (value && !(next as unknown as Record<string, unknown>)[field]) {
        Object.assign(next, { [field]: value })
      }
    }

    results.set(primaryId, next)
  }

  return [...results.values()]
}

export const resolveMany = async (client: WikiBase, ids: readonly LookupId[]): Promise<WikidataIds[]> => {
  const response = await client.query<Binding>(findManyByIds(ids))
  return parseWikidataIds(response)
}

export const findManyByTMDB = (ids: readonly { readonly id: string | number; readonly type: TMDBType }[]): string =>
  findManyByIds(ids.map(item => ({ provider: 'tmdb', ...item })))
