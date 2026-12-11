import {
  resolveMany,
  type LookupId,
  type WikidataIds,
} from '#shared/utils/wikidata/media'
import type { WikiBase as LegacyWikiBase } from '#shared/utils/wikidata/client'
import { defineProvider } from '../../utils/providers'
import { WikibaseClient, type WikibaseClientOptions } from './client'

export type WikibaseProviderOptions = WikibaseClientOptions

export interface WikibaseTitleResolver {
  resolve(input: LookupId): Promise<WikidataIds[]>
  resolveOne(input: LookupId): Promise<WikidataIds | null>
}

export interface WikibaseEntityResolver {
  resolve(input: unknown): Promise<never[]>
  resolveOne(input: unknown): Promise<null>
}

/**
 * Wikibase integration. All domain-specific resolver APIs live here, while
 * ReelCross itself only knows how to register providers and aggregate results.
 */
export class WikibaseProvider {
  readonly name = 'wikibase'
  readonly client: WikibaseClient

  readonly titles: WikibaseTitleResolver
  readonly people: WikibaseEntityResolver
  readonly companies: WikibaseEntityResolver

  constructor(options: WikibaseProviderOptions) {
    this.client = new WikibaseClient(options)

    this.titles = {
      resolve: input => resolveMany(
        this.client as unknown as LegacyWikiBase,
        [input],
      ),
      resolveOne: async (input) => {
        const [first] = await this.titles.resolve(input)
        return first ?? null
      },
    }

    // These domains are exposed now; their query implementations can be added
    // without changing ReelCross's public API.
    this.people = {
      resolve: async () => [],
      resolveOne: async () => null,
    }
    this.companies = {
      resolve: async () => [],
      resolveOne: async () => null,
    }
  }
}

export const provider = defineProvider(
  (options: WikibaseProviderOptions) => new WikibaseProvider(options),
)

export type { LookupId, WikidataIds, WikibaseClientOptions }
