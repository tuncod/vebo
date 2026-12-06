import { createClient } from '../utils/tmdb'

export async function createContext() {
  return {
    tmdb: await createClient()
  }
}

export type GraphQLContext = Awaited<
  ReturnType<typeof createContext>
>
