import type { WikibaseProvider } from './wikibase'

/** People-specific Wikibase operations will live here. */
export class WikibasePeopleProvider {
  constructor(readonly wikibase: WikibaseProvider) {}
}

export function createWikibasePeopleProvider(wikibase: WikibaseProvider) {
  return new WikibasePeopleProvider(wikibase)
}
