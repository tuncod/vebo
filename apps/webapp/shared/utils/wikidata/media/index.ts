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

const PROPERTY_FIELDS = {
  P345: 'imdb',
  P3136: 'elcinema',
  P1874: 'netflix',
  P9586: 'apple',
  P9751: 'apple',
  P1258: 'rt',
  P1712: 'metacritic',
  P6127: 'letterboxd',
  P11460: 'plex',
  P4947: 'tmdb',
  P4983: 'tmdb',
  P8013: 'traktSlug',
  P12492: 'traktId',
  P3868: 'mdl',
  P4086: 'mal',
  P4087: 'malManga',
  P1985: 'ann',
  P8729: 'anilist',
  P7434: 'kitsu',
  P12427: 'notifymoe',
  P11349: 'animeplanet',
  P5646: 'anidb',
  P5032: 'tvmaze',
  P2603: 'tvdb',
  P4803: 'fanart',
  P3984: 'subreddit',
} as const satisfies Record<string, ProviderField>

const PROPERTY_IDS = Object.keys(PROPERTY_FIELDS)
const RELATED_PATH = '(wdt:P179|^wdt:P179|wdt:P361|^wdt:P361|wdt:P527|^wdt:P527)'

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
const entityValues = (ids: readonly string[]): string => ids.map(id => '      wd:' + id).join('\n')

const buildTMDBBranch = (ids: readonly string[], type: TMDBType): string => [
  '  {',
  '    VALUES ?lookupTmdb {',
  values(ids),
  '    }',
  '    ?matchedEntity wdt:' + (type === 'movie' ? 'P4947' : 'P4983') + ' ?lookupTmdb.',
  '    BIND("' + type + '" AS ?lookupType)',
  '  }',
].join('\n')

const buildIMDbBranch = (ids: readonly string[]): string => [
  '  {',
  '    VALUES ?imdb {',
  values(ids),
  '    }',
  '    ?matchedEntity wdt:P345 ?imdb.',
  '  }',
].join('\n')

const propertyValues = PROPERTY_IDS.map(id => '    wdt:' + id).join('\n')

/** Builds the fast, direct-entity lookup. Related entities are fetched separately. */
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

  return [
    'SELECT DISTINCT ?matchedEntity ?lookupType ?property ?identifier',
    'WHERE {',
    '  { ' + branches.join('\nUNION\n') + ' }',
    '  ?matchedEntity ?property ?identifier.',
    '  VALUES ?property {',
    propertyValues,
    '  }',
    '}',
  ].join('\n')
}

const buildRelatedQuery = (primaryIds: readonly string[]): string => [
  'SELECT DISTINCT ?primaryEntity ?relatedEntity',
  'WHERE {',
  '  VALUES ?primaryEntity {',
  entityValues(primaryIds),
  '  }',
  '  ?relatedEntity ' + RELATED_PATH + ' ?primaryEntity.',
  '  FILTER(?relatedEntity != ?primaryEntity)',
  '}',
].join('\n')

const buildEntityIdentifiersQuery = (entityIds: readonly string[]): string => [
  'SELECT DISTINCT ?entity ?property ?identifier',
  'WHERE {',
  '  VALUES ?entity {',
  entityValues(entityIds),
  '  }',
  '  ?entity ?property ?identifier.',
  '  VALUES ?property {',
  propertyValues,
  '  }',
  '}',
].join('\n')

const getValue = (binding: Binding, key: string): string | null => binding[key]?.value?.trim() || null
const getQID = (uri: string | null): string | null => uri?.match(/(?:entity\/|entity\/)(Q\d+)$/)?.[1] ?? null
const getPropertyId = (uri: string | null): string | null => uri?.match(/prop\/direct\/(P\d+)$/)?.[1] ?? null

const createEmptyResult = (wikidata: string, type: TMDBType | null = null): WikidataIds => ({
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

const addIdentifier = (result: WikidataIds, property: string | null, value: string | null): WikidataIds => {
  if (!property || !value || !(property in PROPERTY_FIELDS)) return result
  const field = PROPERTY_FIELDS[property as keyof typeof PROPERTY_FIELDS]
  if (result[field]) return result
  return { ...result, [field]: value }
}

/** Parse direct-entity identifier rows into one result per matched Wikidata entity. */
export const parseWikidataIds = (response: SparqlResponse<Binding>): WikidataIds[] => {
  const results = new Map<string, WikidataIds>()

  for (const binding of response.results.bindings) {
    const wikidata = getQID(getValue(binding, 'matchedEntity'))
    if (!wikidata) continue

    const lookupType = getValue(binding, 'lookupType')
    const type = lookupType === 'movie' || lookupType === 'tv' ? lookupType : null
    let result = results.get(wikidata) ?? createEmptyResult(wikidata, type)
    if (!result.type && type) result = { ...result, type }
    result = addIdentifier(result, getPropertyId(getValue(binding, 'property')), getValue(binding, 'identifier'))

    if (!result.type) {
      const entityType = getPropertyId(getValue(binding, 'property'))
      if (entityType === 'P4947') result = { ...result, type: 'movie' }
      if (entityType === 'P4983') result = { ...result, type: 'tv' }
    }

    results.set(wikidata, result)
  }

  return [...results.values()]
}

const mergeRelatedIdentifiers = (
  results: WikidataIds[],
  relatedRows: readonly Binding[],
  identifierRows: readonly Binding[],
): WikidataIds[] => {
  const byPrimary = new Map(results.map(result => [result.wikidata, result]))

  for (const row of relatedRows) {
    const primaryId = getQID(getValue(row, 'primaryEntity'))
    const relatedId = getQID(getValue(row, 'relatedEntity'))
    const result = primaryId ? byPrimary.get(primaryId) : null
    if (!result || !relatedId) continue
    if (!result.relatedWikidata.includes(relatedId)) {
      byPrimary.set(primaryId!, { ...result, relatedWikidata: [...result.relatedWikidata, relatedId] })
    }
  }

  const relatedToPrimary = new Map<string, string>()
  for (const row of relatedRows) {
    const primaryId = getQID(getValue(row, 'primaryEntity'))
    const relatedId = getQID(getValue(row, 'relatedEntity'))
    if (primaryId && relatedId && byPrimary.has(primaryId)) relatedToPrimary.set(relatedId, primaryId)
  }

  for (const row of identifierRows) {
    const relatedId = getQID(getValue(row, 'entity'))
    const primaryId = relatedId ? relatedToPrimary.get(relatedId) : null
    const result = primaryId ? byPrimary.get(primaryId) : null
    if (!primaryId || !result) continue
    byPrimary.set(primaryId, addIdentifier(result, getPropertyId(getValue(row, 'property')), getValue(row, 'identifier')))
  }

  return [...byPrimary.values()]
}

/**
 * Resolve primary entities first, then make two small, bounded queries to discover
 * related QIDs and fetch their identifiers. Related values only fill empty fields.
 */
export const resolveMany = async (client: WikiBase, ids: readonly LookupId[]): Promise<WikidataIds[]> => {
  const primaryResponse = await client.query<Binding>(findManyByIds(ids))
  const primaryResults = parseWikidataIds(primaryResponse)
  if (!primaryResults.length) return []

  const relatedResponse = await client.query<Binding>(buildRelatedQuery(primaryResults.map(result => result.wikidata)))
  const relatedIds = [...new Set(relatedResponse.results.bindings
    .map(row => getQID(getValue(row, 'relatedEntity')))
    .filter((id): id is string => Boolean(id)))]

  if (!relatedIds.length) return mergeRelatedIdentifiers(primaryResults, relatedResponse.results.bindings, [])

  const identifierResponse = await client.query<Binding>(buildEntityIdentifiersQuery(relatedIds))
  return mergeRelatedIdentifiers(primaryResults, relatedResponse.results.bindings, identifierResponse.results.bindings)
}

export const findManyByTMDB = (ids: readonly { readonly id: string | number; readonly type: TMDBType }[]): string =>
  findManyByIds(ids.map(item => ({ provider: 'tmdb', ...item })))
