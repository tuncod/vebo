import type {
  ProviderResolver,
  ReelCrossDomain,
  ReelCrossProvider,
} from './utils/providers'
import {
  provider as createWikibaseProvider,
  type WikibaseProviderOptions,
} from './providers/wikibase/wikibase'

export interface ReelCrossOptions {
  readonly providers?: readonly ReelCrossProvider[]
}

export interface ReelCrossWithProvidersOptions extends ReelCrossOptions {
  readonly wikibase?: WikibaseProviderOptions | false
  readonly disableBuiltInProviders?: boolean | readonly ('wikibase')[]
}

export type ReelCrossResults = Record<string, unknown>

function isResolver(value: unknown): value is ProviderResolver {
  return typeof value === 'object'
    && value !== null
    && typeof (value as ProviderResolver).resolve === 'function'
}

/**
 * Provider-agnostic ReelCross core. Providers are registered explicitly with
 * use(), keeping built-in integrations out of the base class.
 */
export class ReelCross {
  private readonly providers = new Map<string, ReelCrossProvider>()

  readonly titles = this.createDomainResolver('titles')
  readonly people = this.createDomainResolver('people')
  readonly companies = this.createDomainResolver('companies')

  constructor(options: ReelCrossOptions = {}) {
    for (const provider of options.providers ?? []) this.use(provider)
  }

  use<TProvider extends ReelCrossProvider>(provider: TProvider): this {
    if (!provider.name.trim()) throw new Error('A ReelCross provider must have a name.')
    this.providers.set(provider.name, provider)
    return this
  }

  getProvider(name: string): ReelCrossProvider | undefined {
    return this.providers.get(name)
  }

  listProviders(): readonly string[] {
    return [...this.providers.keys()]
  }

  private createDomainResolver(domain: ReelCrossDomain) {
    return {
      resolve: async (input: unknown): Promise<ReelCrossResults[]> => {
        const available = [...this.providers.entries()]
          .filter(([, provider]) => isResolver(provider[domain]))

        const resolved = await Promise.all(
          available.map(async ([name, provider]) => ({
            name,
            results: await provider[domain]!.resolve(input),
          })),
        )

        const resultCount = Math.max(0, ...resolved.map(item => item.results.length))
        return Array.from({ length: resultCount }, (_, index) => {
          const result: ReelCrossResults = {}
          for (const item of resolved) {
            const value = item.results[index]
            if (value !== undefined) result[item.name] = value
          }
          return result
        })
      },

      resolveOne: async (input: unknown): Promise<ReelCrossResults | null> => {
        const results = await this.resolveDomain(domain, input)
        return results[0] ?? null
      },
    }
  }

  private async resolveDomain(
    domain: ReelCrossDomain,
    input: unknown,
  ): Promise<ReelCrossResults[]> {
    const available = [...this.providers.entries()]
      .filter(([, provider]) => isResolver(provider[domain]))

    const resolved = await Promise.all(
      available.map(async ([name, provider]) => ({
        name,
        results: await provider[domain]!.resolve(input),
      })),
    )

    const resultCount = Math.max(0, ...resolved.map(item => item.results.length))
    return Array.from({ length: resultCount }, (_, index) => {
      const result: ReelCrossResults = {}
      for (const item of resolved) {
        const value = item.results[index]
        if (value !== undefined) result[item.name] = value
      }
      return result
    })
  }
}

/** ReelCross with optional built-in integrations. */
export class ReelCrossWithProviders extends ReelCross {
  constructor(options: ReelCrossWithProvidersOptions = {}) {
    super(options)

    const disabled = options.disableBuiltInProviders === true
      || (Array.isArray(options.disableBuiltInProviders)
        && options.disableBuiltInProviders.includes('wikibase'))

    if (!disabled && options.wikibase) {
      this.use(createWikibaseProvider(options.wikibase))
    }
  }
}
