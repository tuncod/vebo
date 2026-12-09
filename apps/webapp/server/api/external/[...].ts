import { ofetch } from 'ofetch'
import { setResponseHeader } from 'h3'

const TMDB_API_KEY = '8301a21598f8b45668d5711a814f01f6'

const tmdb = (path, { query } = {}) => {
  return ofetch(`https://api.themoviedb.org/3/${path}`, {
    query,
    headers: {
      Authorization: `Bearer ${TMDB_API_KEY}`,
      Accept: 'application/json',
    },
  })
}

export default defineEventHandler(async (event) => {
  const path = event.context.params._
  const query = getQuery(event)

  const data = await tmdb(path, {
    query,
  })

  // setResponseHeader(event, 'x-tmdb-keys-used', String(usedKeys.size))
  // setResponseHeader(event, 'x-tmdb-key-attempts', String(i + 1))

  return data
})
