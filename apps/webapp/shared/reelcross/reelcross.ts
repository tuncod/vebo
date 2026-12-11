import {
  ReelCrossBase,
  type ReelCrossBaseOptions,
} from './base'
import {
  provider as createWikibaseProvider,
  type WikibaseProviderOptions,
} from './providers/wikibase/wikibase'
import type { ReelCrossProvider } from './utils/providers'

export interface ReelCrossOptions extends Omit<ReelCrossBaseOptions, 'providers'> {
  /** Enable built-in providers. Defaults to true. */
  readonly providers?: boolean
  readonly wikibase?: WikibaseProviderOptions
  /** Additional custom providers to register during construction. */
  readonly customProviders?: readonly ReelCrossProvider[]
}

/** Main ReelCross class, with built-in providers enabled by default. */
export class ReelCross extends ReelCrossBase {
  constructor(options: ReelCrossOptions = {}) {
    super()

    if (options.providers !== false && options.wikibase) {
      this.use(createWikibaseProvider(options.wikibase))
    }

    for (const provider of options.customProviders ?? []) {
      this.use(provider)
    }
  }
}

export { ReelCrossBase }
export type { ReelCrossBaseOptions }
export * from './errors'
export type { ReelCrossProvider, ReelCrossDomain } from './utils/providers'
