import { WikibaseProvider, type WikibaseProviderOptions } from './providers/wikibase/wikibase'

export interface ReelCrossOptions {
  readonly wikibase: WikibaseProviderOptions
}

/**
 * Main ReelCross entry point. Providers are initialized lazily and cached
 * for the lifetime of this instance.
 */
export class ReelCross {
  private wikibaseInstance?: Promise<WikibaseProvider>

  constructor(private readonly options: ReelCrossOptions) {}

  get wikibase(): Promise<WikibaseProvider> {
    return this.wikibaseInstance ??= Promise.resolve(
      new WikibaseProvider(this.options.wikibase),
    )
  }
}
