import {
  provider as wikibaseProvider,
  type WikibaseProviderOptions,
} from './providers/wikibase/wikibase'
import { createWikibaseTitlesProvider } from './providers/wikibase/titles'
import { createWikibasePeopleProvider } from './providers/wikibase/people'
import { createWikibaseCompaniesProvider } from './providers/wikibase/companies'

export interface ReelCrossOptions {
  readonly wikibase: WikibaseProviderOptions
}

/**
 * ReelCross exposes domain-first namespaces. Each domain adapter receives the
 * same provider instance, so the Wikibase client is shared across domains.
 */
export class ReelCross {
  readonly titles: {
    readonly wikibase: ReturnType<typeof createWikibaseTitlesProvider>
  }

  readonly people: {
    readonly wikibase: ReturnType<typeof createWikibasePeopleProvider>
  }

  readonly companies: {
    readonly wikibase: ReturnType<typeof createWikibaseCompaniesProvider>
  }

  constructor(options: ReelCrossOptions) {
    const wikibase = wikibaseProvider(options.wikibase)

    this.titles = {
      wikibase: createWikibaseTitlesProvider(wikibase),
    }
    this.people = {
      wikibase: createWikibasePeopleProvider(wikibase),
    }
    this.companies = {
      wikibase: createWikibaseCompaniesProvider(wikibase),
    }
  }
}
