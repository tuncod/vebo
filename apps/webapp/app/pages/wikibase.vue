
<script setup lang="ts">
import { WikiBase, resolveMany } from '#shared/utils/wikidata'
import type { WikidataIds } from '#shared/utils/wikidata'
import {
  WIKIDATA_INSTANCE,
  WIKIDATA_SPARQL_ENDPOINT,
  WIKIDATA_SPARQL_USERAGENT,
} from '#shared/constants'

const wikibase = new WikiBase({
  instance: WIKIDATA_INSTANCE,
  sparqlEndpoint: WIKIDATA_SPARQL_ENDPOINT,
  userAgent: WIKIDATA_SPARQL_USERAGENT,
})

const tmdb = useTMDB()

const provider = ref<'imdb' | 'tmdb'>('imdb')
const type = ref<'movie' | 'tv'>('movie')
const id = ref('tt0137523')

const pending = ref(false)
const error = ref<string | null>(null)
const results = ref<WikidataIds[]>([])
const selectedIndex = ref(0)
const result = computed(() => results.value[selectedIndex.value] ?? null)
const tmdbDetails = ref(null)

const lookup = async () => {
  if (pending.value) return

  pending.value = true
  error.value = null
  results.value = []
  selectedIndex.value = 0
  tmdbDetails.value = null

  try {
    const input = provider.value === 'imdb'
      ? { provider: 'imdb' as const, id: id.value.trim() }
      : {
          provider: 'tmdb' as const,
          id: id.value.trim(),
          type: type.value,
        }

    const matches = await resolveMany(wikibase, [input])

    if (!matches.length) {
      throw new Error('No Wikidata match found.')
    }

    results.value = matches
    await loadTMDBDetails()
  }
  catch (cause) {
    error.value = cause instanceof Error
      ? cause.message
      : 'Something went wrong.'
  }
  finally {
    pending.value = false
  }
}

const loadTMDBDetails = async () => {
  tmdbDetails.value = null
  if (!result.value?.tmdb || !result.value.type) return

  const tmdbId = Number(result.value.tmdb)
  tmdbDetails.value = result.value.type === 'movie'
    ? await tmdb.movies.details({ movie_id: tmdbId })
    : await tmdb.tv_series.details({ series_id: tmdbId })
}

const selectResult = async (index: number) => {
  selectedIndex.value = index
  error.value = null
  try {
    await loadTMDBDetails()
  }
  catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Unable to load TMDB details.'
  }
}

const providerIds = computed(() => {
  if (!result.value) return []

  return Object.entries(result.value)
    .filter(([key]) => !['wikidata', 'type'].includes(key))
    .map(([provider, value]) => ({ provider, value }))
})
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-6">
    <header>
      <h1 class="text-2xl font-bold">
        Wikidata ID Resolver
      </h1>
      <p class="text-sm text-gray-500">
        Resolve media identifiers across providers.
      </p>
    </header>

    <form class="space-y-4" @submit.prevent="lookup">
      <div class="flex gap-2">
        <button
          v-for="item in ['imdb', 'tmdb']"
          :key="item"
          type="button"
          class="rounded-lg border px-4 py-2 capitalize"
          :class="provider === item ? 'bg-primary text-white' : ''"
          @click="provider = item"
        >
          {{ item }}
        </button>
      </div>

      <div v-if="provider === 'tmdb'">
        <label class="mb-2 block text-sm font-medium">
          Media type
        </label>

        <select v-model="type" class="w-full rounded-lg border p-3">
          <option value="movie">Movie</option>
          <option value="tv">TV Series</option>
        </select>
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium">
          {{ provider.toUpperCase() }} ID
        </label>

        <input
          v-model="id"
          class="w-full rounded-lg border p-3"
          :placeholder="provider === 'imdb' ? 'tt0137523' : '550'"
          required
        />
      </div>

      <button
        type="submit"
        class="w-full rounded-lg bg-primary p-3 font-medium text-white disabled:opacity-50"
        :disabled="pending || !id.trim()"
      >
        {{ pending ? 'Resolving...' : 'Resolve IDs' }}
      </button>
    </form>

    <p v-if="error" class="rounded-lg bg-red-100 p-3 text-red-700">
      {{ error }}
    </p>

    <section v-if="result" class="space-y-4">
      <div v-if="results.length > 1" class="rounded-xl border p-4">
        <h2 class="mb-3 font-semibold">Multiple Wikidata matches</h2>
        <p class="mb-3 text-sm text-gray-500">Choose the matching entity. Different media types are kept separate.</p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="(item, index) in results"
            :key="item.wikidata"
            type="button"
            class="rounded-lg border px-3 py-2 text-sm"
            :class="selectedIndex === index ? 'bg-primary text-white' : ''"
            @click="selectResult(index)"
          >
            {{ item.wikidata }} · {{ item.type ?? 'unknown type' }}
          </button>
        </div>
      </div>

      <div class="rounded-xl border p-4">
        <h2 class="mb-3 font-semibold">
          Wikidata entity
        </h2>

        <a
          :href="`https://www.wikidata.org/wiki/${result.wikidata}`"
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary underline"
        >
          {{ result.wikidata }}
        </a>

        <p class="mt-1 text-sm text-gray-500">
          Type: {{ result.type ?? 'Unknown / ambiguous' }}
        </p>
        <p v-if="result.tmdbMovie || result.tmdbTV" class="mt-2 text-sm text-gray-500">
          TMDB movie: {{ result.tmdbMovie ?? 'n/a' }} · TMDB TV: {{ result.tmdbTV ?? 'n/a' }}
        </p>
      </div>

      <div class="rounded-xl border p-4">
        <h2 class="mb-3 font-semibold">
          External identifiers
        </h2>

        <div
          v-for="item in providerIds"
          :key="item.provider"
          class="flex justify-between gap-4 border-b py-2 last:border-0"
        >
          <span class="capitalize text-gray-500">
            {{ item.provider }}
          </span>

          <span class="break-all text-right">
            {{ item.value ?? 'null' }}
          </span>
        </div>
      </div>

      <div v-if="tmdbDetails" class="rounded-xl border p-4">
        <h2 class="mb-2 font-semibold">
          TMDB details
        </h2>

        <pre class="overflow-auto text-xs">{{ tmdbDetails }}</pre>
      </div>

      <details class="rounded-xl border p-4">
        <summary class="cursor-pointer font-semibold">
          Raw normalized result
        </summary>

        <pre class="mt-3 overflow-auto text-xs">{{ result }}</pre>
      </details>
    </section>
  </main>
</template>
