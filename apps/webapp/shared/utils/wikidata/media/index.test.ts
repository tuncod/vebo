import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findManyByIds, parseWikidataIds } from './index'
import type { SparqlBinding, SparqlResponse } from '../client'

const binding = (value: string, type: SparqlBinding['type'] = 'literal'): SparqlBinding => ({ value, type })
const row = (values: Record<string, string>): Record<string, SparqlBinding> => Object.fromEntries(
  Object.entries(values).map(([key, value]) => [
    key,
    binding(value, ['entity', 'matchedEntity'].includes(key) ? 'uri' : 'literal'),
  ]),
)
const qid = (id: string) => `http://www.wikidata.org/entity/${id}`

describe('findManyByIds', () => {
  it('normalizes IMDb IDs and resolves a unified set of provider identifiers', () => {
    const query = findManyByIds([{ provider: 'imdb', id: ' TT0137523 ' }])
    assert.match(query, /VALUES \\?imdb\\s*\\{\\s*"tt0137523"/)
    assert.match(query, /wdt:P345 \\?imdb/)
    assert.match(query, /wdt:P4947 \\?tmdbMovie/)
    assert.match(query, /wdt:P4983 \\?tmdbTV/)
    assert.match(query, /wdt:P9586\\|wdt:P9751/)
  })

  it('supports movie and TV lookup branches without exposing split output fields', () => {
    const query = findManyByIds([
      { provider: 'tmdb', id: '0550', type: 'movie' },
      { provider: 'tmdb', id: 1399, type: 'tv' },
    ])
    assert.match(query, /wdt:P4947 \\?lookupTmdb/)
    assert.match(query, /wdt:P4983 \\?lookupTmdb/)
    assert.match(query, /wdt:P8013 \\?traktSlug/)
    assert.match(query, /wdt:P12492 \\?traktId/)
    assert.match(query, /wdt:P4086 \\?mal/)
    assert.match(query, /wdt:P4087 \\?malManga/)
    assert.match(query, /wdt:P5646 \\?anidb/)
    assert.match(query, /wdt:P11349 \\?animeplanet/)
    assert.match(query, /wdt:P1985 \\?ann/)
    assert.match(query, /related/)
    assert.doesNotMatch(query, /\\?tmdbMovie\\s*$/m)
  })

  it('rejects malformed identifiers and empty input', () => {
    assert.throws(() => findManyByIds([{ provider: 'imdb', id: '123' }]), /Invalid IMDb ID/)
    assert.throws(() => findManyByIds([{ provider: 'tmdb', id: '-1', type: 'movie' }]), /Invalid TMDB ID/)
    assert.throws(() => findManyByIds([]), /At least one lookup ID/)
  })
})

describe('parseWikidataIds', () => {
  it('folds related anime IDs into one primary result and prefers primary values', () => {
    const response = {
      head: { vars: [] },
      results: {
        bindings: [
          row({
            entity: qid('Q17052242'),
            matchedEntity: qid('Q22099861'),
            relation: 'related',
            mal: 'related-mal',
            anilist: 'related-anilist',
          }),
          row({
            entity: qid('Q22099861'),
            matchedEntity: qid('Q22099861'),
            relation: 'match',
            lookupType: 'tv',
            tmdbTV: '65676',
            imdb: 'tt1234567',
            traktSlug: 'shows/example',
            traktId: '42',
          }),
          row({
            entity: qid('Q20715984'),
            matchedEntity: qid('Q22099861'),
            relation: 'related',
            mal: 'related-mal-2',
            anidb: '77',
          }),
        ],
      },
    } as SparqlResponse<Record<string, SparqlBinding>>

    const [media] = parseWikidataIds(response)
    assert.ok(media)
    assert.equal(parseWikidataIds(response).length, 1)
    assert.equal(media.wikidata, 'Q22099861')
    assert.deepEqual(media.relatedWikidata, ['Q17052242', 'Q20715984'])
    assert.equal(media.type, 'tv')
    assert.equal(media.tmdb, '65676')
    assert.equal(media.imdb, 'tt1234567')
    assert.equal(media.mal, 'related-mal')
    assert.equal(media.anilist, 'related-anilist')
    assert.equal(media.anidb, '77')
    assert.equal(media.traktId, '42')
    assert.equal(media.traktSlug, 'shows/example')
    assert.equal('tmdbMovie' in media, false)
    assert.equal('tmdbTV' in media, false)
  })

  it('merges Apple identifiers from either Wikidata property into apple', () => {
    const response = {
      head: { vars: [] },
      results: {
        bindings: [
          row({
            entity: qid('Q1'),
            matchedEntity: qid('Q1'),
            relation: 'match',
            apple: 'apple-id',
          }),
        ],
      },
    } as SparqlResponse<Record<string, SparqlBinding>>
    assert.equal(parseWikidataIds(response)[0]?.apple, 'apple-id')
  })

  it('does not invent a type for unknown or ambiguous entities', () => {
    const response = {
      head: { vars: [] },
      results: {
        bindings: [
          row({
            entity: qid('Q99'),
            matchedEntity: qid('Q99'),
            relation: 'match',
          }),
        ],
      },
    } as SparqlResponse<Record<string, SparqlBinding>>
    assert.equal(parseWikidataIds(response)[0]?.type, null)
  })
})
