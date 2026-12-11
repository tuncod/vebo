# Results and errors

## Result shape

ReelCross returns an array of result objects. Each object groups provider data under that provider's registered name:

```ts
const matches = await reelcross.titles.resolve({
  provider: 'imdb',
  id: 'tt0137523',
})

// Conceptual shape:
[
  {
    wikibase: {
      wikidata: 'Q...',
      imdb: 'tt0137523',
      tmdb: '...',
      // Other identifiers and links from Wikidata
    },
    'my-catalog': {
      catalogId: '...',
      title: '...',
    },
  },
]
```

Provider-specific fields are kept intact and namespaced. ReelCross does not flatten them into one shared object.

## How aggregation works

For a domain, ReelCross calls every registered provider that implements that domain. Calls run concurrently.

The current implementation combines provider arrays by index:

- index `0` from each provider is placed in result object `0`;
- index `1` from each provider is placed in result object `1`;
- and so on, until the longest provider result array is exhausted.

This is positional aggregation only. ReelCross does not currently compare identifiers, determine whether two providers refer to the same real-world entity, deduplicate matches, or reconcile conflicting values.

That means providers should return results in a predictable order if their entries are intended to line up.

If no registered provider implements the requested domain, `resolve()` returns an empty array and `resolveOne()` returns `null`.

## resolveOne()

The domain-level `resolveOne(input)` runs the same aggregation as `resolve(input)` and returns its first result:

```ts
const match = await reelcross.titles.resolveOne({
  provider: 'imdb',
  id: 'tt0137523',
})
```

It does not ask each provider to use its own optional `resolveOne()` method.

## Error classes

ReelCross exports a common base error and provider-related errors from its current source entry point:

| Error | Code | Meaning |
| --- | --- | --- |
| `ReelCrossError` | varies | Base class for ReelCross errors. |
| `InvalidProviderError` | `INVALID_PROVIDER` | Provider is missing a valid non-empty name. |
| `DuplicateProviderError` | `DUPLICATE_PROVIDER` | A provider with that name is already registered. |
| `ProviderNotFoundError` | `PROVIDER_NOT_FOUND` | Represents a provider lookup failure. |
| `ProviderResolutionError` | `PROVIDER_RESOLUTION_FAILED` | A provider's resolver threw while resolving a domain. |

A provider resolution failure is wrapped in `ProviderResolutionError`. The error includes:

- `providerName`: the provider that failed;
- `domain`: the domain being resolved;
- `cause`: the original thrown value, where supported by the runtime's `Error` implementation.

Example:

```ts
import {
  ProviderResolutionError,
} from '#shared/reelcross/reelcross'

try {
  await reelcross.titles.resolve({
    provider: 'imdb',
    id: 'tt0137523',
  })
}
catch (error) {
  if (error instanceof ProviderResolutionError) {
    console.error(error.providerName, error.domain, error.cause)
  }

  throw error
}
```

### Current implementation note

`ProviderNotFoundError` is defined and exported, but the current `getProvider()` method returns `undefined` for an unknown name and `remove()` returns `false`. The current registry does not throw `ProviderNotFoundError` automatically.
