import type { WikiBase, SparqlBinding, SparqlResponse } from '../client'

export type TMDBType = 'movie' | 'tv'

export type LookupId =
  | { readonly provider: 'tmdb'; readonly id: string | number; readonly type: TMDBType }
  | { readonly provider: 'imdb'; readonly id: string }

export interface WikidataIds {
  readonly wikidata: string
  readonly type: TMDBType | null
  readonly matchedWikidata: string
  readonly relatedTo: string | null
  readonly tmdb: string | null
  readonly tmdbMovie: string | null
  readonly tmdbTV: string | null
  readonly imdb: string | null
  readonly elcinema: string | null
  readonly netflix: string | null
  readonly apple: string | null
  readonly appleMovie: string | null
  readonly appleTV: string | null
  readonly rt: string | null
  readonly metacritic: string | null
  readonly letterboxd: string | null
  readonly plex: string | null
  readonly trakt: string | null
  readonly traktId: string | null
  /** @deprecated Use trakt for the Trakt path/slug. */
  readonly traktTV: string | null
  readonly mdl: string | null
  readonly mal: string | null
  readonly malManga: string | null
  readonly ann: string | null
  readonly anilist: string | null
  readonly kitsu: string | null
  readonly notifymoe: string | null
  readonly animeplanet: string | null
  readonly ann: string | null
  readonly anidb: string | null
  readonly tvmaze: string | null
  readonly tvdb: string | null
  readonly fanart: string | null
  readonly subreddit: string | null
}

type Binding = Record<string, SparqlBinding>

const PROVIDERS = {
  imdb: 'P345',
  tmdbMovie: 'P4947',
  tmdbTV: 'P4983',
  elcinema: 'P3136',
  netflix: 'P1874',
  appleMovie: 'P9586',
  appleTV: 'P9751',
  rt: 'P1258',
  metacritic: 'P1712',
  letterboxd: 'P6127',
  plex: 'P11460',
  trakt: 'P8013',
  traktId: 'P12492',
  mdl: 'P3868',
  mal: 'P4086',
  malManga: 'P4087',
  ann: 'P1985',
  anilist: 'P8729',
  kitsu: 'P7434',
  notifymoe: 'P12427',
  animeplanet: 'P11349',
  ann: 'P1985',
  anidb: 'P5646',
  tvmaze: 'P5032',
  tvdb: 'P2603',
  fanart: 'P4803',
  subreddit: 'P3984',
} as const

const normalizeTMDBId = (id: string | number): string => {
  const value = String(id).trim()
  if (!/^\d+$/.test(value)) throw new TypeError(`Invalid TMDB ID: ${value}`)
  const numeric = Number(value)
  if (!Number.isSafeInteger(numeric) || numeric <= 0) throw new RangeError(`Invalid TMDB ID: ${value}`)
  return String(numeric)
}

const normalizeIMDbId = (id: string): string => {
  const value = id.trim().toLowerCase()
  if (!/^tt\d+$/.test(value)) throw new TypeError(`Invalid IMDb ID: ${id}`)
  return value
}

const normalizeLookup = (lookup: LookupId): LookupId => lookup.provider === 'tmdb'
  ? { ...lookup, id: normalizeTMDBId(lookup.id) }
  : { ...lookup, id: normalizeIMDbId(lookup.id) }

const getLookupKey = (lookup: LookupId): string => lookup.provider === 'tmdb'
  ? `tmdb:${lookup.type}:${lookup.id}`
  : `imdb:${lookup.id}`

const values = (ids: readonly string[]): string => ids.map(id => `      "${id}"`).join('\n')

const buildTMDBBranch = (ids: readonly string[], type: TMDBType): string => {
  const property = type === 'movie' ? 'P4947' : 'P4983'
  return `
  {
    VALUES ?lookupTmdb {
${values(ids)}
    }
    ?matchedEntity wdt:${property} ?lookupTmdb.
    BIND("${type}" AS ?lookupType)
  }`
}

const buildIMDbBranch = (ids: readonly string[]): string => `
  {
    VALUES ?imdb {
${values(ids)}
    }
    ?matchedEntity wdt:P345 ?imdb.
  }`

/** Build a multi-ID Wikidata query and enrich every matching entity with provider IDs. */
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

  const providerFields = Object.entries(PROVIDERS).map(([name, property]) => `  OPTIONAL { ?entity wdt:${property} ?${name}. }`).join('\n')
  return `
SELECT DISTINCT
  ?entity
  ?matchedEntity
  ?relation
  ?type
  ?tmdb
${Object.keys(PROVIDERS).map(name => `  ?${name}`).join('\n')}
WHERE {
  { ${branches.join('\nUNION\n')} }
  {
    { BIND(?matchedEntity AS ?entity) BIND("match" AS ?relation) }
    UNION
    {
      ?entity wdt:P179 ?matchedEntity.
      BIND("related" AS ?relation)
    }
  }
  ${providerFields}
  BIND(
    IF(?relation = "match" && BOUND(?lookupType), ?lookupType,
      IF(BOUND(?tmdbMovie) && !BOUND(?tmdbTV), "movie",
        IF(BOUND(?tmdbTV) && !BOUND(?tmdbMovie), "tv", "unknown")
      )
    ) AS ?type
  )
  BIND(
    IF(?relation = "match" && BOUND(?lookupTmdb), ?lookupTmdb,
      IF(BOUND(?tmdbMovie) && !BOUND(?tmdbTV), ?tmdbMovie,
        IF(BOUND(?tmdbTV) && !BOUND(?tmdbMovie), ?tmdbTV, "")
      )
    ) AS ?tmdb
  )
}
`
}

const getValue = (binding: Binding, key: string): string | null => binding[key]?.value?.trim() || null
const getQID = (uri: string | null): string | null => uri?.match(/\/entity\/(Q\d+)$/)?.[1] ?? null
const getType = (value: string | null): TMDBType | null => value === 'movie' || value === 'tv' ? value : null

const parseBinding = (binding: Binding): WikidataIds | null => {
  const wikidata = getQID(getValue(binding, 'entity'))
  if (!wikidata) return null
  return {
    wikidata,
    matchedWikidata: getQID(getValue(binding, 'matchedEntity')) ?? wikidata,
    relatedTo: getValue(binding, 'relation') === 'related' ? getQID(getValue(binding, 'matchedEntity')) : null,
    type: getType(getValue(binding, 'type')), tmdb: getValue(binding, 'tmdb'),
    tmdbMovie: getValue(binding, 'tmdbMovie'), tmdbTV: getValue(binding, 'tmdbTV'),
    imdb: getValue(binding, 'imdb'), elcinema: getValue(binding, 'elcinema'), netflix: getValue(binding, 'netflix'),
    apple: getValue(binding, 'appleMovie') ?? getValue(binding, 'appleTV'),
    appleMovie: getValue(binding, 'appleMovie'), appleTV: getValue(binding, 'appleTV'),
    rt: getValue(binding, 'rt'), metacritic: getValue(binding, 'metacritic'),
    letterboxd: getValue(binding, 'letterboxd'), plex: getValue(binding, 'plex'), trakt: getValue(binding, 'trakt'),
    traktId: getValue(binding, 'traktId'), traktTV: getValue(binding, 'trakt'),
    mdl: getValue(binding, 'mdl'), mal: getValue(binding, 'mal'), malManga: getValue(binding, 'malManga'),
    ann: getValue(binding, 'ann'),
    anilist: getValue(binding, 'anilist'), kitsu: getValue(binding, 'kitsu'), notifymoe: getValue(binding, 'notifymoe'),
    animeplanet: getValue(binding, 'animeplanet'), anidb: getValue(binding, 'anidb'), tvmaze: getValue(binding, 'tvmaze'),
    tvdb: getValue(binding, 'tvdb'), fanart: getValue(binding, 'fanart'), subreddit: getValue(binding, 'subreddit'),
  }
}

/** Merge duplicate SPARQL rows for one entity without overwriting conflicting provider values. */
export const parseWikidataIds = (response: SparqlResponse<Binding>): WikidataIds[] => {
  const records = new Map<string, WikidataIds>()
  for (const binding of response.results.bindings) {
    const record = parseBinding(binding)
    if (!record) continue
    const existing = records.get(record.wikidata)
    if (!existing) { records.set(record.wikidata, record); continue }
    const merged = { ...existing }
    for (const field of Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[]) {
      const current = existing[field]
      const incoming = record[field]
      if (!current || current === incoming) Object.assign(merged, { [field]: current ?? incoming })
    }
    merged.tmdb = existing.tmdb ?? record.tmdb
    merged.type = existing.type ?? record.type
    records.set(record.wikidata, merged)
  }
  return [...records.values()]
}

export const resolveMany = async (client: WikiBase, ids: readonly LookupId[]): Promise<WikidataIds[]> => {
  const response = await client.query<Binding>(findManyByIds(ids))
  return parseWikidataIds(response)
}

export const findManyByTMDB = (ids: readonly { readonly id: string | number; readonly type: TMDBType }[]): string =>
  findManyByIds(ids.map(item => ({ provider: 'tmdb', ...item })));
