import { defineCommand } from 'citty'
import { consola } from 'consola'
import { ofetch } from '#cli/utils/fetch'
//import { WikiBase } from '#shared/utils/wikibase'
import { WikiBase, resolveMany } from '#shared/utils/wikidata'
import { createClient } from '#server/utils/tmdb'
import ora from 'ora'
// import { WIKIDATA_INSTANCE, WIKIDATA_SPARQL_ENDPOINT, WIKIDATA_SPARQL_USERAGENT } from '#shared/constants'
import {
  WIKIDATA_INSTANCE,
  WIKIDATA_SPARQL_ENDPOINT,
  WIKIDATA_SPARQL_USERAGENT,
} from '#shared/constants'

const tmdb = createClient()

const wikibase = new WikiBase({
  instance: WIKIDATA_INSTANCE,
  sparqlEndpoint: WIKIDATA_SPARQL_ENDPOINT,
  userAgent: WIKIDATA_SPARQL_USERAGENT,
})

export default defineCommand({
  meta: { name: 'Import' },
  args: {
    id: {
      type: 'positional',
      description: 'Media ID',
      required: true,
    },
    type: {
      type: 'enum',
      options: ['movie', 'tv'],
      required: true,
      alias: 't',
    },
    source: {
      type: 'enum',
      options: ['imdb', 'tmdb'],
      default: 'imdb',
      alias: 's',
    },
  },
  async run({ args }) {
    const lookup = args.source === 'imdb'
      ? {
          provider: 'imdb' as const,
          id: args.id,
        }
      : {
          provider: 'tmdb' as const,
          id: args.id,
          type: args.type,
        }

    consola.info(`Resolving ${args.source.toUpperCase()} ID: ${args.id}`)

    const results = await resolveMany(wikibase, [lookup])

    if (!results.length) {
      return consola.error('No matching Wikidata entity found.')
    }

    if (results.length > 1) {
      return consola.error('Multiple Wikidata entities found. Manual review required.')
    }

    const media = results[0]

    if (!media.tmdb) {
      return consola.error('No TMDB mapping found for this media.')
    }

    if (media.type && media.type !== args.type) {
      return consola.error(
        `Media type mismatch. Expected ${args.type}, got ${media.type}.`,
      )
    }

    consola.success(`Wikidata: ${media.wikidata}`)
    consola.success(`TMDB: ${media.tmdb}`)
    consola.success(`IMDb: ${media.imdb ?? 'Not available'}`)

    // Continue with your TMDB import using media.tmdb
  }
})
