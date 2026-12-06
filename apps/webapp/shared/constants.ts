export const APP_NAME = process.env.APP_NAME || 'Vebo'
export const APP_VERSION = '0.1.0'

export const DATABASE_URL = process.env.DATABASE_URL

export const TMDB_API_BASE = process.env.TMDB_API_BASE || 'https://api.themoviedb.org/3'

export const WIKIDATA_INSTANCE = process.env.WIKIDATA_INSTANCE || 'https://www.wikidata.org'
export const WIKIDATA_SPARQL_ENDPOINT = process.env.WIKIDATA_SPARQL_ENDPOINT || 'https://query.wikidata.org/sparql'
export const WIKIDATA_SPARQL_USERAGENT = process.env.WIKIDATA_SPARQL_USERAGENT || `${APP_NAME}/${APP_VERSION} (https://github.com/tuncod/vebo)`

export const IMDB_PREFIX_ID = 263
export const TMDB_MOVIES_PREFIX_ID = 739
export const TMDB_TV_PREFIX_ID = 728

export const SQIDS_MIN_LENGTH = process.env.SQIDS_MIN_LENGTH || 11
export const SQIDS_ALPHABET = process.env.SQIDS_ALPHABET || 'FxnXM1kBN6cuhsAvjW3Co7l2RePyY8DwaU04Tzt9fHQrqSVKdpimLGIJOgb5ZE'
