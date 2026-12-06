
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
    .filter(([key]) => !['wikidata', 'type', 'matchedWikidata', 'relatedTo'].includes(key))
    .map(([provider, value]) => ({ provider, value }))
})

const tmdbTitle = computed(() => tmdbDetails.value?.title || tmdbDetails.value?.name || null)
const tmdbOverview = computed(() => tmdbDetails.value?.overview || null)
const tmdbDate = computed(() => tmdbDetails.value?.release_date || tmdbDetails.value?.first_air_date || null)
const tmdbPoster = computed(() => {
  const path = tmdbDetails.value?.poster_path
  return path ? `https://image.tmdb.org/t/p/w500${path}` : null
})
const tmdbBackdrop = computed(() => {
  const path = tmdbDetails.value?.backdrop_path
  return path ? `https://image.tmdb.org/t/p/w1280${path}` : null
})
</script>

<template>
  <main class="min-h-screen bg-background">
    <div class="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <header class="relative isolate overflow-hidden rounded-3xl border border-border bg-card px-6 py-9 shadow-sm sm:px-10 sm:py-12">
        <div class="pointer-events-none absolute -right-16 -top-24 -z-10 size-80 rounded-full bg-primary/5 blur-3xl" />
        <div class="pointer-events-none absolute -bottom-32 left-1/3 -z-10 size-72 rounded-full bg-primary/5 blur-3xl" />
        <div class="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          <span class="size-2 rounded-full bg-emerald-500" />
          VEBO developer tools
          <span class="text-border">/</span>
          Wikidata
        </div>
        <div class="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
          <div class="max-w-2xl">
            <h1 class="font-heading text-4xl font-bold tracking-tight sm:text-5xl">
              Wikibase <span class="text-muted-foreground">resolver.</span>
            </h1>
            <p class="mt-4 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Trace a movie, series or anime across Wikidata and its provider IDs. Inspect the entity, compare matches and see what VEBO can resolve.
            </p>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-2xl border border-border bg-background/70 p-4">
              <div class="text-2xl font-semibold tracking-tight">01</div>
              <div class="mt-1 text-xs text-muted-foreground">Find entity</div>
            </div>
            <div class="rounded-2xl border border-border bg-background/70 p-4">
              <div class="text-2xl font-semibold tracking-tight">30+</div>
              <div class="mt-1 text-xs text-muted-foreground">ID fields</div>
            </div>
          </div>
        </div>
      </header>

      <section class="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
        <div class="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
          <div class="mb-6">
            <p class="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Lookup workspace</p>
            <h2 class="mt-2 text-xl font-semibold tracking-tight">Start with an identifier</h2>
            <p class="mt-1 text-sm leading-6 text-muted-foreground">Choose the source, enter its ID, and let VEBO find the Wikidata entity.</p>
          </div>

          <form class="space-y-5" @submit.prevent="lookup">
            <div>
              <label class="mb-2 block text-sm font-medium">Identifier source</label>
              <div class="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
                <button
                  v-for="item in ['imdb', 'tmdb']"
                  :key="item"
                  type="button"
                  class="rounded-lg px-4 py-2.5 text-sm font-semibold capitalize transition-colors"
                  :class="provider === item ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'"
                  :aria-pressed="provider === item"
                  @click="provider = item"
                >
                  {{ item }}
                </button>
              </div>
            </div>

            <div v-if="provider === 'tmdb'" class="space-y-2">
              <label for="wikibase-type" class="block text-sm font-medium">Media type</label>
              <select id="wikibase-type" v-model="type" class="w-full rounded-xl border border-input bg-background px-3 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring">
                <option value="movie">Movie</option>
                <option value="tv">TV series</option>
              </select>
            </div>

            <div class="space-y-2">
              <label for="wikibase-id" class="block text-sm font-medium">{{ provider.toUpperCase() }} identifier</label>
              <div class="relative">
                <input
                  id="wikibase-id"
                  v-model="id"
                  class="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm outline-none transition placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring"
                  :placeholder="provider === 'imdb' ? 'e.g. tt0137523' : 'e.g. 550'"
                  autocomplete="off"
                  spellcheck="false"
                  required
                >
                <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">ID</span>
              </div>
              <p class="text-xs text-muted-foreground">{{ provider === 'imdb' ? 'IMDb title ID, including the tt prefix.' : 'TMDB numeric ID. Select movie or TV series above.' }}</p>
            </div>

            <button
              type="submit"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="pending || !id.trim()"
            >
              <span v-if="pending" class="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
              <span>{{ pending ? 'Resolving identifier…' : 'Resolve identifier' }}</span>
              <span v-if="!pending" aria-hidden="true">↗</span>
            </button>
          </form>

          <div v-if="error" role="alert" class="mt-5 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
            <div class="flex items-start gap-3">
              <span class="mt-0.5 text-destructive">!</span>
              <div>
                <p class="text-sm font-semibold text-destructive">Lookup failed</p>
                <p class="mt-1 break-words text-sm text-muted-foreground">{{ error }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-4">
          <div v-if="!result && !pending" class="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/50 px-8 py-12 text-center">
            <div class="flex size-16 items-center justify-center rounded-2xl bg-muted text-2xl">⌕</div>
            <h2 class="mt-5 text-lg font-semibold">Your results will appear here</h2>
            <p class="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Run a lookup to inspect the matched Wikidata entity, provider identifiers and TMDB metadata.</p>
          </div>

          <div v-if="pending" class="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-border bg-card px-8 py-12 text-center">
            <div class="size-9 animate-spin rounded-full border-2 border-primary border-r-transparent" />
            <h2 class="mt-5 text-lg font-semibold">Querying Wikidata</h2>
            <p class="mt-2 text-sm text-muted-foreground">Following identifiers and collecting provider references…</p>
          </div>

          <template v-if="result">
            <div v-if="results.length > 1" class="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Disambiguation</p>
                  <h2 class="mt-1 font-semibold">Multiple matches found</h2>
                </div>
                <span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{{ results.length }} entities</span>
              </div>
              <div class="mt-4 flex flex-wrap gap-2">
                <button
                  v-for="(item, index) in results"
                  :key="item.wikidata"
                  type="button"
                  class="rounded-lg border px-3 py-2 text-xs font-medium transition-colors"
                  :class="selectedIndex === index ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted'"
                  :aria-pressed="selectedIndex === index"
                  @click="selectResult(index)"
                >
                  {{ item.wikidata }} <span class="opacity-70">· {{ item.type ?? 'unknown' }}</span>
                </button>
              </div>
            </div>

            <div class="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
              <div class="relative isolate min-h-44 overflow-hidden bg-muted">
                <img v-if="tmdbBackdrop" :src="tmdbBackdrop" alt="" class="absolute inset-0 -z-20 size-full object-cover opacity-25">
                <div class="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/90 to-background/50" />
                <div class="flex min-h-44 items-end gap-4 p-5 sm:p-7">
                  <img v-if="tmdbPoster" :src="tmdbPoster" alt="" class="hidden aspect-[2/3] w-20 rounded-xl object-cover shadow-lg sm:block">
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Resolved</span>
                      <span class="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{{ result.type ?? 'Unknown type' }}</span>
                    </div>
                    <h2 class="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{{ tmdbTitle || result.wikidata }}</h2>
                    <p class="mt-1 text-sm text-muted-foreground">{{ tmdbDate || 'Wikidata entity' }} <span v-if="result.tmdb">· TMDB #{{ result.tmdb }}</span></p>
                    <a :href="`https://www.wikidata.org/wiki/${result.wikidata}`" target="_blank" rel="noopener noreferrer" class="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                      Open Wikidata entity <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </div>
              </div>
              <div class="grid gap-4 border-t border-border p-5 sm:grid-cols-2 sm:p-6">
                <div>
                  <p class="text-xs font-medium text-muted-foreground">Wikidata entity</p>
                  <p class="mt-1 font-mono text-sm font-semibold">{{ result.wikidata }}</p>
                </div>
                <div>
                  <p class="text-xs font-medium text-muted-foreground">Matched from</p>
                  <p class="mt-1 font-mono text-sm font-semibold">{{ result.matchedWikidata || result.wikidata }}</p>
                </div>
                <div v-if="result.relatedTo">
                  <p class="text-xs font-medium text-muted-foreground">Related to</p>
                  <p class="mt-1 font-mono text-sm font-semibold">{{ result.relatedTo }}</p>
                </div>
                <div>
                  <p class="text-xs font-medium text-muted-foreground">TMDB movie / TV</p>
                  <p class="mt-1 text-sm font-semibold">{{ result.tmdbMovie ?? '—' }} <span class="text-muted-foreground">/</span> {{ result.tmdbTV ?? '—' }}</p>
                </div>
              </div>
              <p v-if="tmdbOverview" class="border-t border-border px-5 py-4 text-sm leading-6 text-muted-foreground sm:px-6">{{ tmdbOverview }}</p>
              <p v-else-if="result && !tmdbDetails" class="border-t border-border px-5 py-4 text-sm text-muted-foreground">TMDB metadata is unavailable for this entity. Provider identifiers are still shown below.</p>
            </div>

            <div class="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div class="flex items-end justify-between gap-3">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cross-provider mapping</p>
                  <h2 class="mt-1 text-lg font-semibold">External identifiers</h2>
                </div>
                <span class="text-xs text-muted-foreground">{{ providerIds.filter(item => item.value != null && item.value !== '').length }} available</span>
              </div>
              <div class="mt-4 grid gap-2 sm:grid-cols-2">
                <div v-for="item in providerIds" :key="item.provider" class="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-3">
                  <span class="truncate text-xs font-medium capitalize text-muted-foreground">{{ item.provider }}</span>
                  <span class="min-w-0 break-all text-right font-mono text-xs font-semibold">{{ item.value ?? '—' }}</span>
                </div>
              </div>
            </div>

            <details class="group rounded-2xl border border-border bg-card p-5 shadow-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
                Raw normalized result
                <span class="text-xs font-normal text-muted-foreground group-open:hidden">Show JSON</span>
                <span class="hidden text-xs font-normal text-muted-foreground group-open:inline">Hide JSON</span>
              </summary>
              <pre class="mt-4 max-h-96 overflow-auto rounded-xl bg-muted p-4 text-xs leading-5">{{ JSON.stringify(result, null, 2) }}</pre>
            </details>
          </template>
        </div>
      </section>
    </div>
  </main>
</template>
