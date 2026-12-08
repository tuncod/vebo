# ReelCross

ReelCross is a provider-based entity resolution layer for connecting titles, people, and companies across external catalogs.

It exposes a domain-first API:

```ts
await reelcross.titles.resolve(input)
await reelcross.people.resolve(input)
await reelcross.companies.resolve(input)
```

Each result groups the data returned by providers under that provider's name:

```ts
{
  wikibase: {
    wikidata: 'Q...',
    imdb: 'tt...',
    tmdb: '...',
    // ...
  },
  anotherProvider: {
    // ...
  },
}
```

## Status

The current implementation lives in `apps/webapp/shared/reelcross/`. This directory contains the package documentation; the source has not yet been moved or published as a standalone workspace package.

The current built-in integration is Wikibase. Its title resolver delegates to VEBO's existing Wikidata media resolver. The people and companies resolver surfaces are present, but their implementations are placeholders and currently return no results.

## Core concepts

- **ReelCrossBase** is the provider-agnostic core. It starts without built-in providers.
- **ReelCross** extends the base and is the main entry point. Built-in providers are enabled by default.
- **Providers** implement one or more domains: `titles`, `people`, and `companies`.
- **Resolvers** accept an input and return an array of matches. `resolveOne()` returns the first match or `null`.
- **Provider results** are grouped by provider name, keeping each integration's data separate.

## Quick start

The following example uses the current VEBO source API:

```ts
import { ReelCross } from '#shared/reelcross/reelcross'
import {
  WIKIDATA_INSTANCE,
  WIKIDATA_SPARQL_ENDPOINT,
  WIKIDATA_SPARQL_USERAGENT,
} from '#shared/constants'

const reelcross = new ReelCross({
  wikibase: {
    instance: WIKIDATA_INSTANCE,
    sparqlEndpoint: WIKIDATA_SPARQL_ENDPOINT,
    userAgent: WIKIDATA_SPARQL_USERAGENT,
  },
})

const matches = await reelcross.titles.resolve({
  provider: 'imdb',
  id: 'tt0137523',
})

const match = await reelcross.titles.resolveOne({
  provider: 'imdb',
  id: 'tt0137523',
})
```

The `#shared` import alias is specific to the VEBO Nuxt app. It is not a published-package import path.

## Documentation

- [Usage](docs/usage.md): constructing ReelCross and resolving entities.
- [Providers](docs/providers.md): provider contracts, registration, and removal.
- [Results and errors](docs/results-and-errors.md): result aggregation, error classes, and current limitations.

## Design goals

- Keep the public API domain-first rather than provider-first.
- Keep provider-specific resolver logic inside each provider.
- Allow custom providers without coupling them to built-in integrations.
- Keep provider data namespaced in results.
- Make the base engine usable without any built-in integrations.

## Current limitations

- Only the Wikibase provider is currently wired into `ReelCross`.
- Wikibase title resolution supports IMDb and TMDB lookup inputs through the existing VEBO resolver.
- Wikibase people and companies resolvers are placeholders.
- Provider results are combined by result index. This is positional aggregation, not entity matching or deduplication across providers.
- This documentation does not imply that `packages/reelcross` is already independently installable or published.
