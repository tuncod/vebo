import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findManyByIds, parseWikidataIds, resolveMany } from './index'
import type { SparqlBinding, SparqlResponse } from '../client'

const binding = (value: string, type: SparqlBinding['type'] = 'literal'): SparqlBinding => ({ value, type })
const row = (values: Record<string, string>): Record<string, SparqlBinding> => Object.fromEntries(
  Object.entries(values).map(([key, value]) => [
    key,
    binding(value, ['matchedEntity', 'entity'].includes(key) || key === 'property' ? 'uri' : 'literal'),
  ]),
)
const qid = (id: string) => `http://www.wikidata.org/entity/${id}`
const property = (id: string) => `http://www.wikidata.org/prop/direct/${id}`

describe('findManyByIds', () => {
  it('normalizes IMDb IDs and retrieves direct identifiers as property/value rows', () => {
    const query = findManyByIds([{ provider: 'imdb', id: ' TT0137523 ' }])
    assert.match(query, /VALUES \?imdb\s*\{\s*"tt0137523"/)
    assert.match(query, /\?matchedEntity wdt:P345 \?imdb/)
    assert.match(query, /SELECT DISTINCT \?matchedEntity \?lookupType/)
    assert.doesNotMatch(query, /\?matchedEntity \?property \?identifier/)
    assert.doesNotMatch(query, /wdt:P9586|wdt:P9751/)
    assert.doesNotMatch(query, /OPTIONAL/)
  })

  it('supports movie and TV lookup branches without split result fields', () => {
    const query = findManyByIds([
      { provider: 'tmdb', id: '0550', type: 'movie' },
      { provider: 'tmdb', id: 1399, type: 'tv' },
    ])
    assert.match(query, /wdt:P4947 \?lookupTmdb/)
    assert.match(query, /wdt:P4983 \?lookupTmdb/)
    assert.doesNotMatch(query, /wdt:P8013|wdt:P12492|wdt:P4086|wdt:P11495|wdt:P4087|wdt:P5646|wdt:P11349|wdt:P1985/)
  })

  it('rejects malformed identifiers and empty input', () => {
    assert.throws(() => findManyByIds([{ provider: 'imdb', id: '123' }]), /Invalid IMDb ID/)
    assert.throws(() => findManyByIds([{ provider: 'tmdb', id: '-1', type: 'movie' }]), /Invalid TMDB ID/)
    assert.throws(() => findManyByIds([]), /At least one lookup ID/)
  })
})

describe('parseWikidataIds', () => {
  it('maps property IDs into one unified provider object', () => {
    const response = {
      head: { vars: ['matchedEntity', 'lookupType', 'property', 'identifier'] },
      results: {
        bindings: [
          row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P4983'), identifier: '65676' }),
          row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P345'), identifier: 'tt1234567' }),
          row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P8013'), identifier: 'shows/example' }),
          row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P12492'), identifier: '42' }),
          row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P9751'), identifier: 'apple-id' }),
        ],
      },
    } as SparqlResponse<Record<string, SparqlBinding>>

    const [media] = parseWikidataIds(response)
    assert.ok(media)
    assert.equal(media.wikidata, 'Q22099861')
    assert.equal(media.type, 'tv')
    assert.equal(media.tmdb, '65676')
    assert.equal(media.imdb, 'tt1234567')
    assert.equal(media.traktSlug, 'shows/example')
    assert.equal(media.traktId, '42')
    assert.equal(media.apple, 'apple-id')
    assert.equal('tmdbMovie' in media, false)
    assert.equal('tmdbTV' in media, false)
  })

  it('keeps anime provider identifiers as deduplicated arrays', () => {
    const response = {
      head: { vars: ['matchedEntity', 'property', 'identifier'] },
      results: { bindings: [
        row({ matchedEntity: qid('Q500'), property: property('P4086'), identifier: '123' }),
        row({ matchedEntity: qid('Q500'), property: property('P11495'), identifier: 'kitsu-1' }),
        row({ matchedEntity: qid('Q500'), property: property('P4086'), identifier: '456' }),
        row({ matchedEntity: qid('Q500'), property: property('P4086'), identifier: '123' }),
        row({ matchedEntity: qid('Q500'), property: property('P4087'), identifier: '789' }),
      ] },
    } as SparqlResponse<Record<string, SparqlBinding>>

    const [media] = parseWikidataIds(response)
    assert.deepEqual(media?.mal, ['123', '456'])
    assert.equal(media?.malManga, '789')
    assert.deepEqual(media?.kitsu, ['kitsu-1'])
  })

  it('merges anime IDs from related entities without merging their scalar IDs', async () => {
    const queries: string[] = []
    const responses = [
      {
        head: { vars: ['matchedEntity', 'lookupType'] },
        results: { bindings: [
          row({ matchedEntity: qid('Q100'), lookupType: 'tv' }),
        ] },
      },
      {
        head: { vars: ['entity', 'property', 'identifier'] },
        results: { bindings: [
          row({ entity: qid('Q100'), property: property('P4983'), identifier: '65676' }),
          row({ entity: qid('Q100'), property: property('P9586'), identifier: 'apple-primary' }),
        ] },
      },
      {
        head: { vars: ['primaryEntity', 'relatedEntity', 'property', 'identifier'] },
        results: { bindings: [
          row({ primaryEntity: qid('Q100'), relatedEntity: qid('Q101'), property: property('P4086'), identifier: 'mal-1' }),
          row({ primaryEntity: qid('Q100'), relatedEntity: qid('Q102'), property: property('P4086'), identifier: 'mal-2' }),
          row({ primaryEntity: qid('Q100'), relatedEntity: qid('Q102'), property: property('P8729'), identifier: 'anilist-2' }),
        ] },
      },
    ]
    const client = {
      query: async (sparql: string) => {
        queries.push(sparql)
        return responses.shift()
      },
    } as unknown as import('../client').WikiBase

    const [media] = await resolveMany(client, [{ provider: 'tmdb', id: 65676, type: 'tv' }])
    const relatedQuery = queries[2] ?? ''
    assert.match(relatedQuery, /\?relatedEntity wdt:P179 \?primaryEntity/)
    assert.match(relatedQuery, /\?primaryEntity wdt:P527 \?relatedEntity/)
    assert.doesNotMatch(relatedQuery, /\?primaryEntity wdt:P179 \?relatedEntity/)
    assert.doesNotMatch(relatedQuery, /LIMIT 250/)
    assert.deepEqual(media?.mal, ['mal-1', 'mal-2'])
    assert.deepEqual(media?.anilist, ['anilist-2'])
    assert.equal(media?.tmdb, '65676')
    assert.equal(media?.apple, 'apple-primary')
    assert.deepEqual(media?.relatedWikidata, ['Q101', 'Q102'])
  })

  it('does not invent a type for an entity without a movie or TV identifier', () => {
    const response = {
      head: { vars: ['matchedEntity', 'property', 'identifier'] },
      results: {
        bindings: [
          row({ matchedEntity: qid('Q99'), property: property('P345'), identifier: 'tt99' }),
        ],
      },
    } as SparqlResponse<Record<string, SparqlBinding>>
    assert.equal(parseWikidataIds(response)[0]?.type, null)
  })
})
