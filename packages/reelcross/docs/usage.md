# Usage

> These examples document the current VEBO source implementation. Imports use Nuxt's `#shared` alias and are not yet package exports.

## Create ReelCross

The main `ReelCross` class includes built-in provider support. The `providers` option defaults to `true`.

```ts
import { ReelCross } from '#shared/reelcross/reelcross'

const reelcross = new ReelCross({
  wikibase: {
    instance: 'https://www.wikidata.org',
    sparqlEndpoint: 'https://query.wikidata.org/sparql',
    userAgent: 'YourApp/1.0 (https://example.com; contact@example.com)',
  },
})
```

The Wikibase provider is registered when all required Wikibase options are supplied. Setting `providers: false` disables built-in provider registration:

```ts
const customOnly = new ReelCross({
  providers: false,
  customProviders: [myProvider],
})
```

Disabling built-ins does not disable custom providers.

## Use the provider-free base

Use `ReelCrossBase` when you want the core registry and domain resolvers without built-in integrations:

```ts
import { ReelCrossBase } from '#shared/reelcross/reelcross'

const reelcross = new ReelCrossBase()
reelcross.use(myProvider)
```

The base class also accepts providers in its constructor:

```ts
const reelcross = new ReelCrossBase({
  providers: [myProvider],
})
```

## Resolve a title

A lookup input identifies the external catalog and its identifier.

IMDb:

```ts
const matches = await reelcross.titles.resolve({
  provider: 'imdb',
  id: 'tt0137523',
})
```

TMDB movie:

```ts
const matches = await reelcross.titles.resolve({
  provider: 'tmdb',
  type: 'movie',
  id: 550,
})
```

TMDB TV series:

```ts
const matches = await reelcross.titles.resolve({
  provider: 'tmdb',
  type: 'tv',
  id: 1399,
})
```

The current Wikibase title resolver accepts one lookup input and returns an array because one lookup can produce multiple matching Wikidata entities.

## Resolve one match

Use `resolveOne()` when the first match is enough:

```ts
const match = await reelcross.titles.resolveOne({
  provider: 'imdb',
  id: 'tt0137523',
})

if (match) {
  console.log(match.wikibase.wikidata)
}
```

It returns the first aggregated result or `null` when no results are available.

## Provider lifecycle

Register a provider:

```ts
reelcross.use(myProvider)
```

Remove a provider by its registered name:

```ts
const removed = reelcross.remove('my-provider')
```

`remove()` returns `true` when a provider was removed and `false` when no provider with that name was registered.

Inspect the registry:

```ts
const names = reelcross.listProviders()
const provider = reelcross.getProvider('wikibase')
```

See [Providers](providers.md) for the provider contract and [Results and errors](results-and-errors.md) for failure behavior.
