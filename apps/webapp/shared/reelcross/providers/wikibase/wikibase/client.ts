import { WBK, type WikibaseSdk } from 'wikibase-sdk'
import { ofetch, type $Fetch } from 'ofetch'

export interface WikibaseClientOptions {
  readonly instance: string
  readonly sparqlEndpoint: string
  readonly userAgent: string
  readonly timeout?: number
  readonly retry?: number
}

export interface SparqlBinding {
  readonly type: 'uri' | 'literal' | 'typed-literal' | 'bnode'
  readonly value: string
  readonly datatype?: string
  readonly 'xml:lang'?: string
}

export interface SparqlResponse<
  TBinding extends Record<string, SparqlBinding> = Record<string, SparqlBinding>,
> {
  head: {
    vars: string[]
  }
  results: {
    bindings: TBinding[]
  }
}

export interface WikipediaLinks {
  readonly en: string | null
  readonly ar: string | null
}

interface WikidataEntitiesResponse {
  readonly entities?: Record<string, {
    readonly sitelinks?: Record<string, {
      readonly url?: string
      readonly title?: string
    }>
  }>
}

/** Independent ReelCross transport for the Wikibase provider. */
export class WikibaseClient {
  private readonly builder: WikibaseSdk
  private readonly client: $Fetch

  constructor({
    instance,
    sparqlEndpoint,
    userAgent,
    timeout = 30_000,
    retry = 2,
  }: WikibaseClientOptions) {
    this.builder = WBK({ instance, sparqlEndpoint })
    this.client = ofetch.create({
      headers: {
        'User-Agent': userAgent,
        Accept: 'application/sparql-results+json',
      },
      timeout,
      retry,
      retryDelay: 1_000,
    })
  }

  build(sparql: string): string {
    return this.builder.sparqlQuery(sparql)
  }

  query<
    TBinding extends Record<string, SparqlBinding> = Record<string, SparqlBinding>,
  >(sparql: string): Promise<SparqlResponse<TBinding>> {
    return this.client<SparqlResponse<TBinding>>(this.build(sparql))
  }

  async getWikipediaLinks(ids: readonly string[]): Promise<Record<string, WikipediaLinks>> {
    const output: Record<string, WikipediaLinks> = {}
    const chunks: string[][] = []

    for (let index = 0; index < ids.length; index += 50) {
      chunks.push(ids.slice(index, index + 50))
    }

    for (const chunk of chunks) {
      const response = await this.client<WikidataEntitiesResponse>(
        'https://www.wikidata.org/w/api.php',
        {
          query: {
            action: 'wbgetentities',
            ids: chunk.join('|'),
            props: 'sitelinks/urls',
            sitefilter: 'enwiki|arwiki',
            format: 'json',
            origin: '*',
          },
        },
      )

      for (const id of chunk) {
        const sitelinks = response.entities?.[id]?.sitelinks ?? {}
        const en = sitelinks.enwiki
        const ar = sitelinks.arwiki
        output[id] = {
          en: en?.url ?? (en?.title ? 'https://en.wikipedia.org/wiki/' + encodeURIComponent(en.title.replace(/ /g, '_')) : null),
          ar: ar?.url ?? (ar?.title ? 'https://ar.wikipedia.org/wiki/' + encodeURIComponent(ar.title.replace(/ /g, '_')) : null),
        }
      }
    }

    return output
  }
}

