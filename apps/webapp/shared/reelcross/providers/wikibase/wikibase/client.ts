import { WikiBase, type WikiBaseOptions } from '#shared/utils/wikidata/client'

/**
 * ReelCross-owned Wikibase client.
 *
 * It intentionally adapts the existing, stable Wikidata transport without
 * changing anything under shared/utils/wikidata.
 */
export class WikibaseClient extends WikiBase {
  constructor(options: WikiBaseOptions) {
    super(options)
  }
}

export type { WikiBaseOptions }
