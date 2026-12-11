export type ReelCrossDomain = 'titles' | 'people' | 'companies'

export interface ProviderResolver<TInput = unknown, TResult = unknown> {
  resolve(input: TInput): Promise<readonly TResult[]>
  resolveOne?(input: TInput): Promise<TResult | null>
}

export interface ReelCrossProvider {
  readonly name: string
  readonly titles?: ProviderResolver<any, any>
  readonly people?: ProviderResolver<any, any>
  readonly companies?: ProviderResolver<any, any>
}

export type ProviderFactory<TOptions, TProvider extends ReelCrossProvider> =
  (options: TOptions) => TProvider

/**
 * Defines a provider factory while preserving its option and instance types.
 */
export function defineProvider<TOptions, TProvider extends ReelCrossProvider>(
  factory: ProviderFactory<TOptions, TProvider>,
): ProviderFactory<TOptions, TProvider> {
  return factory
}
