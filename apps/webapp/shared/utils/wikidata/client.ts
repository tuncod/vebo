import { WBK, type WikibaseSdk } from 'wikibase-sdk'
import { ofetch, type $Fetch } from 'ofetch'

export interface WikiBaseOptions {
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

export class WikiBase {
  private readonly builder: WikibaseSdk
  private readonly client: $Fetch

  constructor({
    instance,
    sparqlEndpoint,
    userAgent,
    timeout = 30_000,
    retry = 2,
  }: WikiBaseOptions) {
    this.builder = WBK({
      instance,
      sparqlEndpoint,
    })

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
}
