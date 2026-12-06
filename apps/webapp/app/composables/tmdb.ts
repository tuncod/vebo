import { TMDB as BaseTMDB } from '@lorenzopant/tmdb'
import type { TMDBOptions } from '@lorenzopant/tmdb/types'

/**
 * The SDK doesn't expose a baseURL option, so keep its internal URL override
 * isolated here instead of spreading that implementation detail across the app.
 */
class VeboTMDB extends BaseTMDB {
  constructor(accessToken: string, options: TMDBOptions, baseURL: string) {
    super(accessToken, options)

    // ApiClient.baseUrl is private in the SDK's types, but remains a normal
    // property at runtime. This is the only place where we rely on that detail.
    const client = (this as unknown as { client: { baseUrl: string } }).client
    client.baseUrl = baseURL
  }
}

/**
 * Returns a TMDB client routed through VEBO's same-origin API proxy.
 *
 * The SDK stores the options object by reference, so updating its language
 * when the active locale changes affects subsequent requests without
 * recreating the client.
 */
export const useTMDB = () => {
  const { locale } = useI18n()
  const requestURL = useRequestURL()
  const baseURL = new URL('/api/external', requestURL).toString().replace(/\/$/, '')

  const options: TMDBOptions = {
    language: locale.value as NonNullable<TMDBOptions['language']>,
    images: {
      secure_images_url: true,
      autocomplete_paths: true,
      image_language_priority: {
        posters: ['null', 'en', 'ar', '*'],
      },
      auto_include_image_language: true,
    },
    retry: true,
  }

  // The proxy authenticates upstream requests on the server. This placeholder
  // is removed by the proxy and is never a TMDB credential.
  const tmdb = new VeboTMDB('demo-key', options, baseURL)

  watch(
    locale,
    (language) => {
      options.language = language as NonNullable<TMDBOptions['language']>
    },
    { flush: 'sync' },
  )

  return tmdb
}
