export type ProviderFactory<TOptions, TProvider> = (options: TOptions) => TProvider

/**
 * Defines a provider factory while preserving its option and instance types.
 * Kept intentionally small so provider registration stays framework-agnostic.
 */
export function defineProvider<TOptions, TProvider>(
  factory: ProviderFactory<TOptions, TProvider>,
): ProviderFactory<TOptions, TProvider> {
  return factory
}
