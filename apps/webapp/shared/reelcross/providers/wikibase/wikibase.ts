import { resolveMany, type LookupId, type WikidataIds } from '#shared/utils/wikidata/media'
import { WikibaseClient, type WikiBaseOptions } from './wikibase/client'

export interface WikibaseProviderOptions extends WikiBaseOptions {}

export class WikibaseProvider {
  readonly client: WikibaseClient

  constructor(options: WikibaseProviderOptions) {
    this.client = new WikibaseClient(options)
  }

  resolveMany(ids: readonly LookupId[]): Promise<WikidataIds[]> {
    return resolveMany(this.client, ids)
  }
}

export type { LookupId, WikidataIds, WikibaseProviderOptions }
