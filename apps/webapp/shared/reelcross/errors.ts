import type { ReelCrossDomain } from './utils/providers'

export type ReelCrossErrorCode =
  | 'INVALID_PROVIDER'
  | 'DUPLICATE_PROVIDER'
  | 'PROVIDER_NOT_FOUND'
  | 'PROVIDER_RESOLUTION_FAILED'

export class ReelCrossError extends Error {
  readonly code: ReelCrossErrorCode

  constructor(
    message: string,
    code: ReelCrossErrorCode,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'ReelCrossError'
    this.code = code
  }
}

export class InvalidProviderError extends ReelCrossError {
  constructor(message: string) {
    super(message, 'INVALID_PROVIDER')
    this.name = 'InvalidProviderError'
  }
}

export class DuplicateProviderError extends ReelCrossError {
  constructor(providerName: string) {
    super(`A provider named "${providerName}" is already registered.`, 'DUPLICATE_PROVIDER')
    this.name = 'DuplicateProviderError'
  }
}

export class ProviderNotFoundError extends ReelCrossError {
  constructor(providerName: string) {
    super(`No provider named "${providerName}" is registered.`, 'PROVIDER_NOT_FOUND')
    this.name = 'ProviderNotFoundError'
  }
}

export class ProviderResolutionError extends ReelCrossError {
  readonly providerName: string
  readonly domain: ReelCrossDomain

  constructor(
    providerName: string,
    domain: ReelCrossDomain,
    cause: unknown,
  ) {
    super(
      `Provider "${providerName}" failed to resolve ${domain}.`,
      'PROVIDER_RESOLUTION_FAILED',
      { cause },
    )
    this.name = 'ProviderResolutionError'
    this.providerName = providerName
    this.domain = domain
  }
}
