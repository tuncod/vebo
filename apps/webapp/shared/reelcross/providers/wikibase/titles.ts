import { resolveMany, type LookupId, type WikidataIds } from '#shared/utils/wikidata/media'
import type { WikiBase as LegacyWikiBase } from '#shared/utils/wikidata/client'
import type { WikibaseProvider } from './wikibase'

/** Title-specific Wikibase operations. Shares the root provider's client. */
export class WikibaseTitlesProvider {
  constructor(private readonly wikibase: WikibaseProvider) {}

  resolveMany(ids: readonly LookupId[]): Promise<WikidataIds[]> {
    // The legacy resolver accepts its client nominally because it has private
    // fields. The ReelCross transport implements the same public contract.
    return resolveMany(this.wikibase.client as unknown as LegacyWikiBase, ids)
  }
}

export function createWikibaseTitlesProvider(wikibase: WikibaseProvider) {
  return new WikibaseTitlesProvider(wikibase)
}

export type { LookupId, WikidataIds }
