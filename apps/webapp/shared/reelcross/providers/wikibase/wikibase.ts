import { resolveMany, type LookupId, type WikidataIds } from '#shared/utils/wikidata/media'
import type { WikiBase as LegacyWikiBase } from '#shared/utils/wikidata/client'
import { WikibaseClient, type WikibaseClientOptions } from './wikibase/client'

export interface WikibaseProviderOptions extends WikibaseClientOptions {}

export class WikibaseProvider {
  readonly client: WikibaseClient

  constructor(options: WikibaseProviderOptions) {
    this.client = new WikibaseClient(options)
  }

  resolveMany(ids: readonly LookupId[]): Promise<WikidataIds[]> {
    // The existing resolver accepts the legacy client class nominally because
    // it has private fields. The public transport contract is identical.
    return resolveMany(this.client as unknown as LegacyWikiBase, ids)
  }
}

export type { LookupId, WikidataIds, WikibaseProviderOptions }
