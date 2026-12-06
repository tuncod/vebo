import { TMDB as BaseTMDB } from '@lorenzopant/tmdb'
import type { TMDBOptions } from '@lorenzopant/tmdb/types'
import freekeys from 'freekeys'

export class TMDB extends BaseTMDB {
  constructor(options: TMDBOptions = {}) {
    super('apikey', options)
  }

  async initialize() {
    const { tmdb_key } = await freekeys()
    this.client.accessToken = tmdb_key

    return this
  }
}

let clientPromise: Promise<TMDB> | undefined

export function createClient(options: TMDBOptions = {}) {
  return clientPromise ??= new TMDB(options).initialize()
}

export const tmdb = createClient()
