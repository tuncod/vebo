import type {
  ProviderResolver,
  ReelCrossDomain,
  ReelCrossProvider,
} from './utils/providers'
import {
  DuplicateProviderError,
  InvalidProviderError,
  ProviderNotFoundError,
  ProviderResolutionError,
} from './errors'

export interface ReelCrossBaseOptions {
  readonly providers?: readonly ReelCrossProvider[]
}

export type ReelCrossResults = Record<string, unknown>

function isResolver(value: unknown): value is ProviderResolver<any, any> {
  return typeof value === 'object'
    && value !== null
    && typeof (value as ProviderResolver).resolve === 'function'
}

/** Provider-agnostic core. Built-in integrations belong in the ReelCross subclass. */
export class ReelCrossBase {
  private readonly registeredProviders = new Map<string, ReelCrossProvider>()

  readonly titles = this.createDomainResolver('titles')
  readonly people = this.createDomainResolver('people')
  readonly companies = this.createDomainResolver('companies')

  constructor(options: ReelCrossBaseOptions = {}) {
    for (const provider of options.providers ?? []) this.use(provider)
  }

  use<TProvider extends ReelCrossProvider>(provider: TProvider): this {
    if (!provider || typeof provider.name !== 'string' || !provider.name.trim()) {
      throw new InvalidProviderError('A ReelCross provider must have a non-empty name.')
    }

    if (this.registeredProviders.has(provider.name)) {
      throw new DuplicateProviderError(provider.name)
    }

    this.registeredProviders.set(provider.name, provider)
    return this
  }

  /** Removes a registered provider. Returns false when the name isn't registered. */
  remove(name: string): boolean {
    return this.registeredProviders.delete(name)
  }

  getProvider(name: string): ReelCrossProvider | undefined {
    return this.registeredProviders.get(name)
  }

  listProviders(): readonly string[] {
    return [...this.registeredProviders.keys()]
  }

  private createDomainResolver(domain: ReelCrossDomain) {
    return {
      resolve: (input: unknown): Promise<ReelCrossResults[]> =>
        this.resolveDomain(domain, input),

      resolveOne: async (input: unknown): Promise<ReelCrossResults | null> => {
        const [first] = await this.resolveDomain(domain, input)
        return first ?? null
      },
    }
  }

  private async resolveDomain(
    domain: ReelCrossDomain,
    input: unknown,
  ): Promise<ReelCrossResults[]> {
    const available = [...this.registeredProviders.entries()]
      .filter(([, provider]) => isResolver(provider[domain]))

    const resolved = await Promise.all(
      available.map(async ([name, provider]) => {
        try {
          return {
            name,
            results: await provider[domain]!.resolve(input),
          }
        }
        catch (cause) {
          throw new ProviderResolutionError(name, domain, cause)
        }
      }),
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

export { ProviderNotFoundError }
