import { ofetch } from 'ofetch'
import {
  setResponseHeader,
  getQuery,
  defineEventHandler,
  getMethod,
} from 'h3'

const TMDB_API_KEY = 'fb7bb23f03b6994dafc674c074d01761'

const tmdb = (path, { query } = {}) => {
  return ofetch(`https://api.themoviedb.org/3/${path}`, {
    query: {
      ...query,
      api_key: TMDB_API_KEY,
    },
    headers: {
      Accept: 'application/json',
    },
  })
}

export default defineEventHandler(async (event) => {
  // CORS headers
  setResponseHeader(event, 'Access-Control-Allow-Origin', '*')
  setResponseHeader(event, 'Access-Control-Allow-Methods', 'GET, OPTIONS')
  setResponseHeader(event, 'Access-Control-Allow-Headers', 'Content-Type, Authorization')
  setResponseHeader(event, 'Access-Control-Max-Age', '86400')

  // Handle preflight
  if (getMethod(event) === 'OPTIONS') {
    return ''
  }

  const path = event.context.params._
  const query = getQuery(event)

  return await tmdb(path, { query })
})
