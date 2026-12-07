import { WikibaseClient, type WikibaseClientOptions } from './client'
import { defineProvider } from '../define-provider'

export type WikibaseProviderOptions = WikibaseClientOptions

/** Shared Wikibase connection used by all ReelCross domains. */
export class WikibaseProvider {
  readonly client: WikibaseClient

  constructor(options: WikibaseProviderOptions) {
    this.client = new WikibaseClient(options)
  }
}

export const provider = defineProvider(
  (options: WikibaseProviderOptions) => new WikibaseProvider(options),
)

export type { WikibaseClientOptions }
