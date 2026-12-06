import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findManyByIds, parseWikidataIds } from './index'
import type { SparqlBinding, SparqlResponse } from '../client'

const binding = (value: string, type: SparqlBinding['type'] = 'literal'): SparqlBinding => ({ value, type })
const row = (values: Record<string, string>): Record<string, SparqlBinding> => Object.fromEntries(
  Object.entries(values).map(([key, value]) => [key, binding(value, key === 'entity' ? 'uri' : 'literal')]),
)

describe('findManyByIds', () => {
  it('normalizes IMDb IDs and selects IMDb for every lookup', () => {
    const query = findManyByIds([{ provider: 'imdb', id: ' TT0137523 ' }])
    assert.match(query, /VALUES \?imdb\s*\{\s*"tt0137523"/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P345 \?imdb\. \}/)
    assert.match(query, /\?entity\s+\?type\s+\?tmdb/)
  })

  it('uses distinct TMDB lookup variables and keeps movie and TV provider mappings', () => {
    const query = findManyByIds([
      { provider: 'tmdb', id: '0550', type: 'movie' },
      { provider: 'tmdb', id: 1399, type: 'tv' },
    ])
    assert.match(query, /wdt:P4947 \?lookupTmdb/)
    assert.match(query, /wdt:P4983 \?lookupTmdb/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P345 \?imdb\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P8013 \?trakt\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P4086 \?mal\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P4087 \?malManga\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P5646 \?anidb\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P9586 \?appleMovie\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P9751 \?appleTV\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P11349 \?animeplanet\. \}/)
    assert.match(query, /OPTIONAL \{ \?entity wdt:P1985 \?ann\. \}/)
  })

  it('rejects malformed identifiers', () => {
    assert.throws(() => findManyByIds([{ provider: 'imdb', id: '123' }]), /Invalid IMDb ID/)
    assert.throws(() => findManyByIds([{ provider: 'tmdb', id: '-1', type: 'movie' }]), /Invalid TMDB ID/)
    assert.throws(() => findManyByIds([]), /At least one lookup ID/)
  })
})

describe('parseWikidataIds', () => {
  it('deduplicates rows for the same entity and retains provider identifiers', () => {
    const response = {
      head: { vars: [] },
      results: {
        bindings: [
          row({ entity: 'http://www.wikidata.org/entity/Q42', type: 'movie', tmdb: '550', tmdbMovie: '550', imdb: 'tt0137523', mal: '123' }),
          row({ entity: 'http://www.wikidata.org/entity/Q42', type: 'movie', tmdb: '550', tmdbMovie: '550', imdb: 'tt0137523', mal: '123', malManga: '789', trakt: 'movies/fight-club-1999', traktId: '550', anidb: '22' }),
        ],
      },
    } as SparqlResponse<Record<string, SparqlBinding>>

    const parsed = parseWikidataIds(response)
    assert.equal(parsed.length, 1)
    assert.equal(parsed[0]?.wikidata, 'Q42')
    assert.equal(parsed[0]?.tmdb, '550')
    assert.equal(parsed[0]?.imdb, 'tt0137523')
    assert.equal(parsed[0]?.mal, '123')
    assert.equal(parsed[0]?.malManga, '789')
    assert.equal(parsed[0]?.trakt, 'movies/fight-club-1999')
    assert.equal(parsed[0]?.traktId, '550')
    assert.equal(parsed[0]?.traktTV, 'movies/fight-club-1999')
    assert.equal(parsed[0]?.anidb, '22')
  })

  it('does not invent a type for unknown or ambiguous Wikidata entities', () => {
    const response = {
      head: { vars: [] },
      results: { bindings: [row({ entity: 'http://www.wikidata.org/entity/Q99', type: 'unknown' })] },
    } as SparqlResponse<Record<string, SparqlBinding>>
    assert.equal(parseWikidataIds(response)[0]?.type, null)
  })
})
