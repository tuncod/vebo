# Providers

A provider connects ReelCross to an external catalog or data source. Provider-specific logic belongs inside the provider implementation, not inside the ReelCross core.

## Provider contract

A provider has a unique `name` and may implement one or more domain resolvers:

- `titles`
- `people`
- `companies`

Each resolver implements `resolve(input)` and returns an array of results. It may also implement `resolveOne(input)` for provider-specific single-result behavior. The ReelCross domain facade currently aggregates through each provider's `resolve()` method.

The current type contract is:

```ts
interface ProviderResolver<TInput = unknown, TResult = unknown> {
  resolve(input: TInput): Promise<readonly TResult[]>
  resolveOne?(input: TInput): Promise<TResult | null>
}

interface ReelCrossProvider {
  readonly name: string
  readonly titles?: ProviderResolver<any, any>
  readonly people?: ProviderResolver<any, any>
  readonly companies?: ProviderResolver<any, any>
}
```

## Define a custom provider

A simple custom title provider can look like this:

```ts
import type { ReelCrossProvider } from '#shared/reelcross/reelcross'

interface CatalogTitle {
  catalogId: string
  title: string
}

const catalogProvider: ReelCrossProvider = {
  name: 'my-catalog',

  titles: {
    async resolve(input): Promise<CatalogTitle[]> {
      // Validate the input and query your catalog here.
      return []
    },
  },
}
```

For a reusable provider factory, use `defineProvider()` from the provider utilities:

```ts
import { defineProvider } from '#shared/reelcross/utils/providers'

interface CatalogOptions {
  apiKey: string
}

const createCatalogProvider = defineProvider(
  (options: CatalogOptions) => ({
    name: 'my-catalog',

    titles: {
      async resolve(input: unknown) {
        // Use options.apiKey to query the catalog.
        return []
      },
    },
  }),
)

const catalogProvider = createCatalogProvider({
  apiKey: 'your-api-key',
})
```

The `defineProvider()` helper preserves the factory's option and provider types. It does not register the provider automatically.

## Register providers

With the base class:

```ts
const reelcross = new ReelCrossBase()
reelcross.use(catalogProvider)
```

With the main class:

```ts
const reelcross = new ReelCross({
  customProviders: [catalogProvider],
})
```

Or register after construction:

```ts
reelcross.use(catalogProvider)
```

Provider names are unique within one ReelCross instance. Registering a second provider with an existing name throws `DuplicateProviderError`; it does not silently replace the first provider.

## Remove and inspect providers

```ts
reelcross.remove('my-catalog')
reelcross.getProvider('my-catalog')
reelcross.listProviders()
```

`remove()` returns a boolean. `getProvider()` returns the provider or `undefined`. `listProviders()` returns the registered names.

## Built-in providers

The current main class knows about the Wikibase provider. Configure it with:

| Option | Required | Description |
| --- | --- | --- |
| `instance` | Yes | Wikibase instance URL. |
| `sparqlEndpoint` | Yes | SPARQL query endpoint URL. |
| `userAgent` | Yes | User-Agent sent with HTTP requests. |
| `timeout` | No | Request timeout in milliseconds. Defaults to `30000`. |
| `retry` | No | Retry count. Defaults to `2`. |

The provider exposes all three domain resolver surfaces. At present, only `titles` has an implementation. `people` and `companies` return empty arrays and are reserved for future work.
