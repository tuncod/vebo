import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findManyByIds, findManyByIMDB, parseWikidataIds, resolveMany } from './index'
import type { SparqlBinding, SparqlResponse } from '../client'

const binding = (value: string, type: SparqlBinding['type'] = 'literal'): SparqlBinding => ({ value, type })
const row = (values: Record<string, string>): Record<string, SparqlBinding> => Object.fromEntries(
  Object.entries(values).map(([key, value]) => [
    key,
    binding(value, ['matchedEntity', 'entity', 'primaryEntity', 'relatedEntity'].includes(key) || key === 'property' ? 'uri' : 'literal'),
  ]),
)
const qid = (id: string) => \`http://www.wikidata.org/entity/\${id}\`
const property = (id: string) => \`http://www.wikidata.org/prop/direct/\${id}\`

// Regression fixtures supplied from real-world catalog examples. These are
// query/normalization fixtures, not live network tests against Wikidata.
const imdbFixtures = {
  animeTv: ['tt0388629', 'tt0877057', 'tt2703720'],
  animeMovies: ['tt5311514', 'tt5323662'],
  tv: ['tt3107288', 'tt0279600', 'tt2661044', 'tt9140560'],
  movies: ['tt0137523', 'tt0993846', 'tt0120382'],
  koreanTv: ['tt34809853', 'tt26225038', 'tt40247521'],
  koreanMovies: ['tt6751668', 'tt0364569', 'tt5700672'],
} as const
const allIMDbFixtures = Object.values(imdbFixtures).flat()

describe('findManyByIds', () => {
  it('normalizes IMDb IDs and queries the IMDb property only for initial matching', () => {
    const query = findManyByIds([{ provider: 'imdb', id: ' TT0137523 ' }])
    assert.match(query, /VALUES \?imdb\s*\{\s*"tt0137523"/)
    assert.match(query, /\?matchedEntity wdt:P345 \?imdb/)
    assert.match(query, /SELECT DISTINCT \?matchedEntity \?lookupType/)
    assert.doesNotMatch(query, /\?matchedEntity \?property \?identifier/)
    assert.doesNotMatch(query, /OPTIONAL/)
  })

  it('supports movie and TV TMDB branches in one query', () => {
    const query = findManyByIds([
      { provider: 'tmdb', id: '0550', type: 'movie' },
      { provider: 'tmdb', id: 1399, type: 'tv' },
    ])
    assert.match(query, /wdt:P4947 \?lookupTmdb/)
    assert.match(query, /wdt:P4983 \?lookupTmdb/)
    assert.doesNotMatch(query, /wdt:P8013|wdt:P12492|wdt:P4086|wdt:P11495/)
  })

  it('supports the supplied IMDb regression matrix across anime, TV, movies and Korean titles', () => {
    assert.equal(allIMDbFixtures.length, 18)
    const query = findManyByIMDB(allIMDbFixtures)
    for (const id of allIMDbFixtures) assert.ok(query.includes('"' + id + '"'), 'missing fixture ' + id)
    assert.match(query, /\?matchedEntity wdt:P345 \?imdb/)
    assert.equal((query.match(/"tt\d+"/g) ?? []).length, allIMDbFixtures.length)
  })

  it('deduplicates IMDb IDs after normalization', () => {
    const query = findManyByIMDB(['tt0137523', ' TT0137523 ', 'tt0993846'])
    assert.equal((query.match(/"tt0137523"/g) ?? []).length, 1)
    assert.equal((query.match(/"tt0993846"/g) ?? []).length, 1)
  })

  it('rejects malformed identifiers and empty input', () => {
    assert.throws(() => findManyByIds([{ provider: 'imdb', id: '123' }]), /Invalid IMDb ID/)
    assert.throws(() => findManyByIds([{ provider: 'tmdb', id: '-1', type: 'movie' }]), /Invalid TMDB ID/)
    assert.throws(() => findManyByIds([]), /At least one lookup ID/)
    assert.throws(() => findManyByIMDB([]), /At least one lookup ID/)
  })
})

describe('parseWikidataIds', () => {
  it('maps provider property IDs into a unified object, including TVmaze P8600', () => {
    const response = {
      head: { vars: ['matchedEntity', 'lookupType', 'property', 'identifier'] },
      results: { bindings: [
        row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P4983'), identifier: '65676' }),
        row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P345'), identifier: 'tt1234567' }),
        row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P8013'), identifier: 'shows/example' }),
        row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P12492'), identifier: '42' }),
        row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P9751'), identifier: 'apple-id' }),
        row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P8600'), identifier: '12345' }),
        // P5032 was previously used incorrectly for TVmaze.
        row({ matchedEntity: qid('Q22099861'), lookupType: 'tv', property: property('P5032'), identifier: 'wrong-property' }),
      ] },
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
    assert.equal(media.tvmaze, '12345')
    assert.equal('wrong-property' === media.tvmaze, false)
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

  it('merges anime IDs from directly related entities without merging scalar IDs', async () => {
    const queries: string[] = []
    const responses = [
      { head: { vars: ['matchedEntity', 'lookupType'] }, results: { bindings: [
        row({ matchedEntity: qid('Q100'), lookupType: 'tv' }),
      ] } },
      { head: { vars: ['entity', 'property', 'identifier'] }, results: { bindings: [
        row({ entity: qid('Q100'), property: property('P4983'), identifier: '65676' }),
        row({ entity: qid('Q100'), property: property('P9586'), identifier: 'apple-primary' }),
      ] } },
      { head: { vars: ['primaryEntity', 'relatedEntity', 'property', 'identifier'] }, results: { bindings: [
        row({ primaryEntity: qid('Q100'), relatedEntity: qid('Q101'), property: property('P4086'), identifier: 'mal-1' }),
        row({ primaryEntity: qid('Q100'), relatedEntity: qid('Q102'), property: property('P4086'), identifier: 'mal-2' }),
        row({ primaryEntity: qid('Q100'), relatedEntity: qid('Q102'), property: property('P8729'), identifier: 'anilist-2' }),
      ] } },
    ]
    const client = {
      query: async (sparql: string) => { queries.push(sparql); return responses.shift() },
      getWikipediaLinks: async () => ({ Q100: { en: 'https://en.wikipedia.org/wiki/Example', ar: null } }),
    } as unknown as import('../client').WikiBase

    const [media] = await resolveMany(client, [{ provider: 'tmdb', id: 65676, type: 'tv' }])
    const relatedQuery = queries[2] ?? ''
    assert.match(relatedQuery, /\?relatedEntity wdt:P179 \?primaryEntity/)
    assert.match(relatedQuery, /\?primaryEntity wdt:P527 \?relatedEntity/)
    assert.doesNotMatch(relatedQuery, /\?primaryEntity wdt:P179 \?relatedEntity/)
    assert.deepEqual(media?.mal, ['mal-1', 'mal-2'])
    assert.deepEqual(media?.anilist, ['anilist-2'])
    assert.equal(media?.tmdb, '65676')
    assert.equal(media?.apple, 'apple-primary')
    assert.deepEqual(media?.relatedWikidata, ['Q101', 'Q102'])
    assert.deepEqual(media?.wikipedia, { en: 'https://en.wikipedia.org/wiki/Example', ar: null })
  })

  it('does not invent a media type when it is unknown', () => {
    const response = {
      head: { vars: ['matchedEntity', 'property', 'identifier'] },
      results: { bindings: [
        row({ matchedEntity: qid('Q99'), property: property('P345'), identifier: 'tt99' }),
      ] },
    } as SparqlResponse<Record<string, SparqlBinding>>
    assert.equal(parseWikidataIds(response)[0]?.type, null)
  })
})
