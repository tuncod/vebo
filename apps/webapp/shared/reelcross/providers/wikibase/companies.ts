import type { WikibaseProvider } from './wikibase'

/** Company-specific Wikibase operations will live here. */
export class WikibaseCompaniesProvider {
  constructor(readonly wikibase: WikibaseProvider) {}
}

export function createWikibaseCompaniesProvider(wikibase: WikibaseProvider) {
  return new WikibaseCompaniesProvider(wikibase)
}
