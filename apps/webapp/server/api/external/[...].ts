import { tmdb } from '#server/utils/tmdb'

export default defineEventHandler(async (event) => {
  const path = event.context.params._
  const query = getQuery(event)

  // The browser SDK appends its placeholder api_key to every request.
  // Never forward that value to the upstream TMDB client.
  delete query.api_key

  return tmdb(path, { query })
})
