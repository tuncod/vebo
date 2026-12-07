import type { WikiBase, SparqlBinding, SparqlResponse } from '../client'

export type TMDBType = 'movie' | 'tv'

export type LookupId =
  | { readonly provider: 'tmdb'; readonly id: string | number; readonly type: TMDBType }
  | { readonly provider: 'imdb'; readonly id: string }

export interface WikidataIds {
  readonly wikidata: string
  readonly relatedWikidata: readonly string[]
  readonly type: TMDBType | null

  // Identifiers for the primary media entity.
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
  readonly malManga: string | null
  readonly tvmaze: string | null
  readonly tvdb: string | null
  readonly fanart: string | null
  readonly subreddit: string | null

  // Anime identifiers can belong to related Wikidata entities (e.g. seasons).
  // Keep them as flat, deduplicated lists; another service can classify them.
  readonly mal: readonly string[]
  readonly ann: readonly string[]
  readonly anilist: readonly string[]
  readonly kitsu: readonly string[]
  readonly notifymoe: readonly string[]
  readonly animeplanet: readonly string[]
  readonly anidb: readonly string[]
}

type Binding = Record<string, SparqlBinding>
type ScalarProviderField = Exclude<keyof WikidataIds,
  'wikidata' | 'relatedWikidata' | 'type'
  | 'mal' | 'ann' | 'anilist' | 'kitsu' | 'notifymoe' | 'animeplanet' | 'anidb'
>
type AnimeProviderField = 'mal' | 'ann' | 'anilist' | 'kitsu' | 'notifymoe' | 'animeplanet' | 'anidb'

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
  P4087: 'malManga',
  P5032: 'tvmaze',
  P2603: 'tvdb',
  P4803: 'fanart',
  P3984: 'subreddit',
} as const satisfies Record<string, ScalarProviderField>

const ANIME_PROPERTY_FIELDS = {
  P4086: 'mal',
  P1985: 'ann',
  P8729: 'anilist',
  P11495: 'kitsu',
  P12427: 'notifymoe',
  P11349: 'animeplanet',
  P5646: 'anidb',
} as const satisfies Record<string, AnimeProviderField>

const PROPERTY_IDS = [...Object.keys(PROPERTY_FIELDS), ...Object.keys(ANIME_PROPERTY_FIELDS)]
const ANIME_PROPERTY_IDS = Object.keys(ANIME_PROPERTY_FIELDS)
const RELATED_LIMIT = 100
const IDENTIFIER_BATCH_SIZE = 50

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

const propertyValues = (propertyIds: readonly string[]): string => propertyIds.map(id => '    wdt:' + id).join('\n')

/** Resolve only the matching QIDs first. Keep this query deliberately tiny. */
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
    'SELECT DISTINCT ?matchedEntity ?lookupType',
    'WHERE {',
    '  ' + branches.join('\n  UNION\n  '),
    '}',
  ].join('\n')
}

const buildEntityIdentifiersQuery = (
  entityIds: readonly string[],
  propertyIds: readonly string[] = PROPERTY_IDS,
): string => [
  'SELECT DISTINCT ?entity ?property ?identifier',
  'WHERE {',
  '  VALUES ?entity {',
  entityValues(entityIds),
  '  }',
  '  ?entity ?property ?identifier.',
  '  VALUES ?property {',
  propertyValues(propertyIds),
  '  }',
  '}',
].join('\n')

const buildRelatedQuery = (primaryIds: readonly string[]): string => [
  'SELECT DISTINCT ?primaryEntity ?relatedEntity',
  'WHERE {',
  '  VALUES ?primaryEntity {',
  entityValues(primaryIds),
  '  }',
  '  { ?relatedEntity wdt:P179 ?primaryEntity. }',
  '  UNION',
  '  { ?primaryEntity wdt:P179 ?relatedEntity. }',
  '  FILTER(?relatedEntity != ?primaryEntity)',
  '}',
  'LIMIT ' + RELATED_LIMIT,
].join('\n')

const chunks = <T>(items: readonly T[], size: number): T[][] => {
  const result: T[][] = []
  for (let index = 0; index < items.length; index += size) result.push(items.slice(index, index + size))
  return result
}

const getValue = (binding: Binding, key: string): string | null => binding[key]?.value?.trim() || null
const getQID = (uri: string | null): string | null => uri?.match(/entity\/(Q\d+)$/)?.[1] ?? null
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
  malManga: null,
  tvmaze: null,
  tvdb: null,
  fanart: null,
  subreddit: null,
  mal: [],
  ann: [],
  anilist: [],
  kitsu: [],
  notifymoe: [],
  animeplanet: [],
  anidb: [],
})

const addScalarIdentifier = (
  result: WikidataIds,
  property: string | null,
  value: string | null,
): WikidataIds => {
  if (!property || !value || !(property in PROPERTY_FIELDS)) return result
  const field = PROPERTY_FIELDS[property as keyof typeof PROPERTY_FIELDS]
  if (result[field]) return result
  return { ...result, [field]: value }
}

const addAnimeIdentifier = (
  result: WikidataIds,
  property: string | null,
  value: string | null,
): WikidataIds => {
  if (!property || !value || !(property in ANIME_PROPERTY_FIELDS)) return result
  const field = ANIME_PROPERTY_FIELDS[property as keyof typeof ANIME_PROPERTY_FIELDS]
  if (result[field].includes(value)) return result
  return { ...result, [field]: [...result[field], value] }
}

const addIdentifier = (
  result: WikidataIds,
  property: string | null,
  value: string | null,
): WikidataIds => addAnimeIdentifier(addScalarIdentifier(result, property, value), property, value)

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

    const property = getPropertyId(getValue(binding, 'property'))
    if (!result.type && property === 'P4947') result = { ...result, type: 'movie' }
    if (!result.type && property === 'P4983') result = { ...result, type: 'tv' }

    results.set(wikidata, result)
  }

  return [...results.values()]
}

const mergePrimaryIdentifiers = (
  results: WikidataIds[],
  identifierRows: readonly Binding[],
): WikidataIds[] => {
  const byEntity = new Map(results.map(result => [result.wikidata, result]))

  for (const row of identifierRows) {
    const entityId = getQID(getValue(row, 'entity'))
    const result = entityId ? byEntity.get(entityId) : null
    if (!entityId || !result) continue
    const property = getPropertyId(getValue(row, 'property'))
    let updated = addIdentifier(result, property, getValue(row, 'identifier'))
    if (!updated.type && property === 'P4947') updated = { ...updated, type: 'movie' }
    if (!updated.type && property === 'P4983') updated = { ...updated, type: 'tv' }
    byEntity.set(entityId, updated)
  }

  return [...byEntity.values()]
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
      byPrimary.set(primaryId, { ...result, relatedWikidata: [...result.relatedWikidata, relatedId] })
    }
  }

  const relatedToPrimary = new Map<string, string>()
  for (const row of relatedRows) {
    const primaryId = getQID(getValue(row, 'primaryEntity'))
    const relatedId = getQID(getValue(row, 'relatedEntity'))
    if (primaryId && relatedId && byPrimary.has(primaryId)) relatedToPrimary.set(relatedId, primaryId)
  }

  // Related entities contribute anime-provider IDs only. Their movie/TV IDs
  // must never overwrite or masquerade as identifiers of the primary entity.
  for (const row of identifierRows) {
    const relatedId = getQID(getValue(row, 'entity'))
    const primaryId = relatedId ? relatedToPrimary.get(relatedId) : null
    const result = primaryId ? byPrimary.get(primaryId) : null
    if (!primaryId || !result) continue
    byPrimary.set(primaryId, addAnimeIdentifier(
      result,
      getPropertyId(getValue(row, 'property')),
      getValue(row, 'identifier'),
    ))
  }

  return [...byPrimary.values()]
}


/**
 * Resolve primary entities first, then make two bounded queries to discover
 * related QIDs and collect their anime-provider identifiers.
 */
export const resolveMany = async (client: WikiBase, ids: readonly LookupId[]): Promise<WikidataIds[]> => {
  // 1. Match IMDb/TMDB IDs to QIDs. No provider-property fan-out here.
  const lookupResponse = await client.query<Binding>(findManyByIds(ids))
  const primaryResults = parseWikidataIds(lookupResponse)
  if (!primaryResults.length) return []

  const primaryIds = primaryResults.map(result => result.wikidata)

  // 2. Fetch provider identifiers only for the small set of primary QIDs.
  const primaryIdentifierResponse = await client.query<Binding>(
    buildEntityIdentifiersQuery(primaryIds),
  )
  const withPrimaryIdentifiers = mergePrimaryIdentifiers(
    primaryResults,
    primaryIdentifierResponse.results.bindings,
  )

  // 3. Follow only the direct "part of series" relationship. P361/P527 were
  //    too broad and could expand one title into hundreds of unrelated items.
  const relatedResponse = await client.query<Binding>(buildRelatedQuery(primaryIds))
  const relatedRows = relatedResponse.results.bindings
  const relatedIds = [...new Set(relatedRows
    .map(row => getQID(getValue(row, 'relatedEntity')))
    .filter((id): id is string => Boolean(id)))]
    .filter(id => !primaryIds.includes(id))

  if (!relatedIds.length) return mergeRelatedIdentifiers(withPrimaryIdentifiers, relatedRows, [])

  // 4. Query related anime identifiers in small batches, never scalar movie/TV IDs.
  const relatedIdentifierRows: Binding[] = []
  for (const batch of chunks(relatedIds, IDENTIFIER_BATCH_SIZE)) {
    const response = await client.query<Binding>(
      buildEntityIdentifiersQuery(batch, ANIME_PROPERTY_IDS),
    )
    relatedIdentifierRows.push(...response.results.bindings)
  }

  return mergeRelatedIdentifiers(withPrimaryIdentifiers, relatedRows, relatedIdentifierRows)
}

export const findManyByTMDB = (ids: readonly { readonly id: string | number; readonly type: TMDBType }[]): string =>
  findManyByIds(ids.map(item => ({ provider: 'tmdb', ...item })))
