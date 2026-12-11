import type { WikiBase, SparqlBinding, SparqlResponse, WikipediaLinks } from '../client'

export type TMDBType = 'movie' | 'tv'
export type LookupId =
  | { readonly provider: 'tmdb'; readonly id: string | number; readonly type: TMDBType }
  | { readonly provider: 'imdb'; readonly id: string }

export interface WikidataIds {
  readonly wikidata: string
  readonly relatedWikidata: readonly string[]
  readonly wikipedia: WikipediaLinks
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
  readonly malManga: string | null
  readonly tvmaze: string | null
  readonly tvdb: string | null
  readonly fanart: string | null
  readonly subreddit: string | null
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
  'wikidata' | 'relatedWikidata' | 'wikipedia' | 'type'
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
  P8600: 'tvmaze',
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

export const findManyByTMDB = (ids: readonly { readonly id: string | number; readonly type: TMDBType }[]): string =>
  findManyByIds(ids.map(item => ({ provider: 'tmdb', ...item })))
export const findManyByIMDB = (ids: readonly string[]): string =>
  findManyByIds(ids.map(id => ({ provider: 'imdb', id })))

const buildEntityIdentifiersQuery = (entityIds: readonly string[], propertyIds: readonly string[] = PROPERTY_IDS): string => [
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

const buildRelatedAnimeIdentifiersQuery = (primaryIds: readonly string[]): string => [
  'SELECT DISTINCT ?primaryEntity ?relatedEntity ?property ?identifier',
  'WHERE {',
  '  VALUES ?primaryEntity {',
  entityValues(primaryIds),
  '  }',
  '  {',
  '    { ?relatedEntity wdt:P179 ?primaryEntity. }',
  '    UNION',
  '    { ?primaryEntity wdt:P527 ?relatedEntity. }',
  '  }',
  '  FILTER(?relatedEntity != ?primaryEntity)',
  '  ?relatedEntity ?property ?identifier.',
  '  VALUES ?property {',
  propertyValues(ANIME_PROPERTY_IDS),
  '  }',
  '}',
].join('\n')

const getValue = (binding: Binding, key: string): string | null => binding[key]?.value?.trim() || null
const getQID = (uri: string | null): string | null => uri?.match(/entity\/(Q\d+)$/)?.[1] ?? null
const getPropertyId = (uri: string | null): string | null => uri?.match(/prop\/direct\/(P\d+)$/)?.[1] ?? null
const emptyWikipedia: WikipediaLinks = { en: null, ar: null }

const createEmptyResult = (wikidata: string, type: TMDBType | null = null): WikidataIds => ({
  wikidata,
  relatedWikidata: [],
  wikipedia: emptyWikipedia,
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

const addScalarIdentifier = (result: WikidataIds, property: string | null, value: string | null): WikidataIds => {
  if (!property || !value || !(property in PROPERTY_FIELDS)) return result
  const field = PROPERTY_FIELDS[property as keyof typeof PROPERTY_FIELDS]
  if (result[field]) return result
  return { ...result, [field]: value }
}
const addAnimeIdentifier = (result: WikidataIds, property: string | null, value: string | null): WikidataIds => {
  if (!property || !value || !(property in ANIME_PROPERTY_FIELDS)) return result
  const field = ANIME_PROPERTY_FIELDS[property as keyof typeof ANIME_PROPERTY_FIELDS]
  if (result[field].includes(value)) return result
  return { ...result, [field]: [...result[field], value] }
}
const addIdentifier = (result: WikidataIds, property: string | null, value: string | null): WikidataIds =>
  addAnimeIdentifier(addScalarIdentifier(result, property, value), property, value)

export const parseWikidataIds = (response: SparqlResponse<Binding>): WikidataIds[] => {
  const results = new Map<string, WikidataIds>()
  for (const binding of response.results.bindings) {
    const wikidata = getQID(getValue(binding, 'matchedEntity'))
    if (!wikidata) continue
    const lookupType = getValue(binding, 'lookupType')
    const type = lookupType === 'movie' || lookupType === 'tv' ? lookupType : null
    let result = results.get(wikidata) ?? createEmptyResult(wikidata, type)
    if (!result.type && type) result = { ...result, type }
    const property = getPropertyId(getValue(binding, 'property'))
    result = addIdentifier(result, property, getValue(binding, 'identifier'))
    if (!result.type && property === 'P4947') result = { ...result, type: 'movie' }
    if (!result.type && property === 'P4983') result = { ...result, type: 'tv' }
    results.set(wikidata, result)
  }
  return [...results.values()]
}

const mergePrimaryIdentifiers = (results: WikidataIds[], identifierRows: readonly Binding[]): WikidataIds[] => {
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

const mergeRelatedIdentifiers = (results: WikidataIds[], relatedRows: readonly Binding[]): WikidataIds[] => {
  const byPrimary = new Map(results.map(result => [result.wikidata, result]))
  const relatedToPrimary = new Map<string, string>()
  for (const row of relatedRows) {
    const primaryId = getQID(getValue(row, 'primaryEntity'))
    const relatedId = getQID(getValue(row, 'relatedEntity'))
    const result = primaryId ? byPrimary.get(primaryId) : null
    if (!result || !relatedId) continue
    relatedToPrimary.set(relatedId, primaryId)
    if (!result.relatedWikidata.includes(relatedId)) {
      byPrimary.set(primaryId, { ...result, relatedWikidata: [...result.relatedWikidata, relatedId] })
    }
  }
  for (const row of relatedRows) {
    const relatedId = getQID(getValue(row, 'relatedEntity'))
    const primaryId = relatedId ? relatedToPrimary.get(relatedId) : null
    const result = primaryId ? byPrimary.get(primaryId) : null
    if (!primaryId || !result) continue
    byPrimary.set(primaryId, addAnimeIdentifier(result, getPropertyId(getValue(row, 'property')), getValue(row, 'identifier')))
  }
  return [...byPrimary.values()]
}

/** Resolve IDs, provider identifiers, direct anime-related IDs, and optional Wikipedia sitelinks. */
export const resolveMany = async (client: WikiBase, ids: readonly LookupId[]): Promise<WikidataIds[]> => {
  const lookupResponse = await client.query<Binding>(findManyByIds(ids))
  const primaryResults = parseWikidataIds(lookupResponse)
  if (!primaryResults.length) return []

  const primaryIds = primaryResults.map(result => result.wikidata)
  const primaryIdentifierResponse = await client.query<Binding>(buildEntityIdentifiersQuery(primaryIds))
  const withPrimaryIdentifiers = mergePrimaryIdentifiers(primaryResults, primaryIdentifierResponse.results.bindings)

  const relatedResponse = await client.query<Binding>(buildRelatedAnimeIdentifiersQuery(primaryIds))
  const withRelatedIdentifiers = mergeRelatedIdentifiers(withPrimaryIdentifiers, relatedResponse.results.bindings)

  // Sitelinks are supplemental: a Wikipedia API failure must not break ID resolution.
  try {
    const sitelinks = await client.getWikipediaLinks([
      ...new Set(withRelatedIdentifiers.flatMap(result => [result.wikidata, ...result.relatedWikidata])),
    ])
    return withRelatedIdentifiers.map(result => ({ ...result, wikipedia: sitelinks[result.wikidata] ?? emptyWikipedia }))
  }
  catch {
    return withRelatedIdentifiers
  }
}
