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
    .filter(([key]) => !['wikidata', 'type', 'relatedWikidata'].includes(key))
    .map(([provider, value]) => ({
      provider,
      value: Array.isArray(value) ? value.join(', ') : value,
    }))
})

const availableProviderCount = computed(() =>
  providerIds.value.filter(item => item.value != null && item.value !== '').length,
)

const tmdbTitle = computed(() => tmdbDetails.value?.title || tmdbDetails.value?.name || null)
const tmdbOverview = computed(() => tmdbDetails.value?.overview || null)
const tmdbDate = computed(() => tmdbDetails.value?.release_date || tmdbDetails.value?.first_air_date || null)
const tmdbYear = computed(() => tmdbDate.value?.slice(0, 4) || null)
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
  <main class="min-h-screen overflow-hidden bg-background">
    <div class="pointer-events-none fixed inset-x-0 top-0 -z-0 h-[560px] overflow-hidden">
      <div class="absolute -left-40 -top-48 size-[480px] rounded-full bg-sky-500/[0.07] blur-[110px]" />
      <div class="absolute -right-40 -top-40 size-[520px] rounded-full bg-rose-500/[0.06] blur-[120px]" />
    </div>

    <div class="relative mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="flex size-10 items-center justify-center rounded-2xl border border-border/70 bg-card/70 shadow-sm backdrop-blur-xl">
            <span class="text-lg font-black tracking-tighter text-primary">V.</span>
          </div>
          <div>
            <p class="text-sm font-bold tracking-tight">VEBO <span class="font-normal text-muted-foreground">/ Studio</span></p>
            <p class="text-[11px] text-muted-foreground">Developer workspace</p>
          </div>
        </div>
        <div class="flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-xl">
          <span class="size-1.5 rounded-full bg-emerald-500" />
          Data tools
          <span class="text-border">/</span>
          <span class="font-medium text-foreground">Wikibase</span>
        </div>
      </header>

      <section class="relative overflow-hidden rounded-[2rem] border border-border/70 bg-card/55 shadow-sm backdrop-blur-2xl">
        <div class="absolute inset-0 bg-gradient-to-br from-sky-500/[0.06] via-transparent to-rose-500/[0.05]" />
        <div class="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-end lg:p-12">
          <div class="max-w-3xl">
            <div class="mb-5 flex flex-wrap items-center gap-2">
              <span class="rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-300">Entity explorer</span>
              <span class="text-xs text-muted-foreground">IMDb × TMDB × Wikidata</span>
            </div>
            <h1 class="text-4xl font-semibold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              One title.<br class="sm:hidden">
              <span class="bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text text-transparent">A universe of IDs.</span>
            </h1>
            <p class="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
              Follow the connections behind a movie, series or anime. Resolve its Wikidata entity, inspect linked seasons and compare identifiers across the catalog.
            </p>
          </div>
          <div class="flex items-center gap-3 lg:pb-1">
            <div class="rounded-2xl border border-border/70 bg-background/55 px-4 py-3 backdrop-blur-xl">
              <p class="text-2xl font-semibold tracking-tight">01</p>
              <p class="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">Lookup</p>
            </div>
            <div class="rounded-2xl border border-border/70 bg-background/55 px-4 py-3 backdrop-blur-xl">
              <p class="text-2xl font-semibold tracking-tight">30<span class="text-muted-foreground">+</span></p>
              <p class="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">ID fields</p>
            </div>
          </div>
        </div>
        <div class="relative flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/60 bg-background/30 px-6 py-3.5 text-[11px] text-muted-foreground backdrop-blur-xl sm:px-9 lg:px-12">
          <span class="flex items-center gap-2"><span class="size-1.5 rounded-full bg-amber-400" /> IMDb identity</span>
          <span class="flex items-center gap-2"><span class="size-1.5 rounded-full bg-rose-500" /> TMDB metadata</span>
          <span class="flex items-center gap-2"><span class="size-1.5 rounded-full bg-sky-500" /> Wikidata graph</span>
        </div>
      </section>

      <section class="grid items-start gap-6 xl:grid-cols-[350px_minmax(0,1fr)]">
        <aside class="space-y-4">
          <div class="rounded-[1.75rem] border border-border/70 bg-card/75 p-5 shadow-sm backdrop-blur-xl sm:p-6">
            <div class="mb-6">
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">01 / Search</p>
              <h2 class="mt-2 text-xl font-semibold tracking-tight">Find an entity</h2>
              <p class="mt-1.5 text-sm leading-6 text-muted-foreground">Start with an ID from a provider you trust.</p>
            </div>

            <form class="space-y-5" @submit.prevent="lookup">
              <div>
                <label class="mb-2 block text-xs font-semibold text-muted-foreground">SOURCE</label>
                <div class="grid grid-cols-2 gap-1 rounded-xl border border-border/70 bg-muted/60 p-1">
                  <button
                    v-for="item in ['imdb', 'tmdb']"
                    :key="item"
                    type="button"
                    class="rounded-lg px-3 py-2.5 text-sm font-semibold capitalize transition-all duration-200"
                    :class="provider === item ? 'bg-background text-foreground shadow-sm ring-1 ring-border/70' : 'text-muted-foreground hover:text-foreground'"
                    :aria-pressed="provider === item"
                    @click="provider = item"
                  >
                    {{ item }}
                  </button>
                </div>
              </div>

              <div v-if="provider === 'tmdb'" class="space-y-2">
                <label for="wikibase-type" class="block text-xs font-semibold text-muted-foreground">MEDIA TYPE</label>
                <select id="wikibase-type" v-model="type" class="w-full rounded-xl border border-border/80 bg-background/70 px-3.5 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-primary/40">
                  <option value="movie">Movie</option>
                  <option value="tv">TV series</option>
                </select>
              </div>

              <div class="space-y-2">
                <label for="wikibase-id" class="block text-xs font-semibold text-muted-foreground">{{ provider.toUpperCase() }} IDENTIFIER</label>
                <input
                  id="wikibase-id"
                  v-model="id"
                  class="w-full rounded-xl border border-border/80 bg-background/70 px-4 py-3.5 font-mono text-sm outline-none transition placeholder:font-sans placeholder:text-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-primary/40"
                  :placeholder="provider === 'imdb' ? 'tt0137523' : '550'"
                  autocomplete="off"
                  spellcheck="false"
                  required
                >
                <p class="text-xs leading-5 text-muted-foreground">{{ provider === 'imdb' ? 'IMDb title ID, including the tt prefix.' : 'TMDB numeric ID for the selected media type.' }}</p>
              </div>

              <button
                type="submit"
                class="group flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-3.5 text-sm font-semibold text-background transition-all duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="pending || !id.trim()"
              >
                <span v-if="pending" class="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                <span>{{ pending ? 'Resolving…' : 'Resolve identifier' }}</span>
                <span v-if="!pending" class="transition-transform group-hover:translate-x-0.5" aria-hidden="true">↗</span>
              </button>
            </form>

            <div v-if="error" role="alert" class="mt-5 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5">
              <p class="text-xs font-semibold text-destructive">Lookup failed</p>
              <p class="mt-1 break-words text-xs leading-5 text-muted-foreground">{{ error }}</p>
            </div>
          </div>

          <div class="rounded-[1.5rem] border border-border/60 bg-card/45 p-4 backdrop-blur-xl">
            <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">How it works</p>
            <div class="mt-3 space-y-3">
              <div class="flex items-center gap-3 text-xs">
                <span class="flex size-7 items-center justify-center rounded-lg bg-amber-400/10 font-bold text-amber-500">1</span>
                <span class="text-muted-foreground">Resolve source identifier</span>
              </div>
              <div class="flex items-center gap-3 text-xs">
                <span class="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 font-bold text-sky-500">2</span>
                <span class="text-muted-foreground">Inspect Wikidata relationships</span>
              </div>
              <div class="flex items-center gap-3 text-xs">
                <span class="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 font-bold text-rose-500">3</span>
                <span class="text-muted-foreground">Compare provider identifiers</span>
              </div>
            </div>
          </div>
        </aside>

        <div class="min-w-0 space-y-5">
          <div v-if="!result && !pending" class="flex min-h-[440px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-border/80 bg-card/35 px-8 py-12 text-center backdrop-blur-xl">
            <div class="flex size-16 items-center justify-center rounded-2xl border border-border/70 bg-card/80 text-2xl text-muted-foreground shadow-sm">⌕</div>
            <p class="mt-6 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Waiting for input</p>
            <h2 class="mt-2 text-xl font-semibold tracking-tight">The graph starts here.</h2>
            <p class="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Run a lookup to reveal the matched entity, its linked catalog IDs and available metadata.</p>
          </div>

          <div v-if="pending" class="flex min-h-[440px] flex-col items-center justify-center rounded-[1.75rem] border border-border/70 bg-card/50 px-8 py-12 text-center backdrop-blur-xl">
            <div class="relative flex size-12 items-center justify-center">
              <span class="absolute inset-0 animate-ping rounded-full bg-primary/10" />
              <span class="size-8 animate-spin rounded-full border-2 border-primary border-r-transparent" />
            </div>
            <p class="mt-6 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Live lookup</p>
            <h2 class="mt-2 text-xl font-semibold">Querying the knowledge graph</h2>
            <p class="mt-2 text-sm text-muted-foreground">Resolving identifiers and collecting linked references…</p>
          </div>

          <template v-if="result">
            <div v-if="results.length > 1" class="rounded-2xl border border-border/70 bg-card/65 p-4 backdrop-blur-xl sm:p-5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Disambiguation</p>
                  <h2 class="mt-1 text-sm font-semibold">Choose the matching entity</h2>
                </div>
                <span class="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">{{ results.length }} matches</span>
              </div>
              <div class="mt-4 flex flex-wrap gap-2">
                <button
                  v-for="(item, index) in results"
                  :key="item.wikidata"
                  type="button"
                  class="rounded-xl border px-3 py-2 text-xs font-medium transition-colors"
                  :class="selectedIndex === index ? 'border-primary/40 bg-primary/10 text-foreground' : 'border-border bg-background/60 text-muted-foreground hover:bg-muted'"
                  :aria-pressed="selectedIndex === index"
                  @click="selectResult(index)"
                >
                  <span class="font-mono">{{ item.wikidata }}</span>
                  <span class="ml-1 opacity-60">· {{ item.type ?? 'unknown' }}</span>
                </button>
              </div>
            </div>

            <article class="overflow-hidden rounded-[1.75rem] border border-border/70 bg-card/70 shadow-sm backdrop-blur-xl">
              <div class="relative isolate min-h-[300px] overflow-hidden bg-muted/50 sm:min-h-[340px]">
                <img v-if="tmdbBackdrop" :src="tmdbBackdrop" alt="" class="absolute inset-0 -z-20 size-full object-cover opacity-35">
                <div class="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/90 to-background/55" />
                <div class="absolute inset-0 -z-10 bg-gradient-to-t from-background/80 via-transparent to-background/10" />
                <div class="flex min-h-[300px] items-end gap-5 p-5 sm:min-h-[340px] sm:gap-7 sm:p-8">
                  <div class="hidden shrink-0 sm:block">
                    <img v-if="tmdbPoster" :src="tmdbPoster" alt="" class="aspect-[2/3] w-28 rounded-2xl border border-white/15 object-cover shadow-xl lg:w-36">
                    <div v-else class="flex aspect-[2/3] w-28 items-center justify-center rounded-2xl border border-border/70 bg-card/70 text-xs text-muted-foreground lg:w-36">No poster</div>
                  </div>
                  <div class="min-w-0 flex-1 pb-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                        <span class="size-1.5 rounded-full bg-emerald-500" /> Resolved
                      </span>
                      <span class="rounded-full border border-border/70 bg-background/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-md">{{ result.type ?? 'Unknown type' }}</span>
                      <span v-if="tmdbYear" class="text-xs text-muted-foreground">{{ tmdbYear }}</span>
                    </div>
                    <h2 class="mt-4 max-w-2xl text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">{{ tmdbTitle || result.wikidata }}</h2>
                    <p class="mt-2 text-xs text-muted-foreground">
                      <span v-if="result.tmdb">TMDB #{{ result.tmdb }}</span>
                      <span v-if="result.tmdb" class="mx-1.5 text-border">·</span>
                      Wikidata entity {{ result.wikidata }}
                    </p>
                    <a :href="`https://www.wikidata.org/wiki/${result.wikidata}`" target="_blank" rel="noopener noreferrer" class="mt-5 inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/55 px-3.5 py-2 text-xs font-semibold backdrop-blur-xl transition-colors hover:bg-background/85">
                      Explore on Wikidata <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </div>
              </div>

              <div class="grid gap-0 border-t border-border/70 sm:grid-cols-3">
                <div class="border-b border-border/70 p-4 sm:border-b-0 sm:border-r sm:p-5">
                  <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Wikidata</p>
                  <p class="mt-2 font-mono text-sm font-semibold">{{ result.wikidata }}</p>
                  <p class="mt-1 text-[11px] text-muted-foreground">Canonical entity</p>
                </div>
                <div class="border-b border-border/70 p-4 sm:border-b-0 sm:border-r sm:p-5">
                  <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Related entities</p>
                  <p class="mt-2 text-sm font-semibold">{{ result.relatedWikidata.length || 0 }}</p>
                  <p class="mt-1 truncate text-[11px] text-muted-foreground">{{ result.relatedWikidata.length ? result.relatedWikidata.join(', ') : 'No linked entities found' }}</p>
                </div>
                <div class="p-4 sm:p-5">
                  <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Provider coverage</p>
                  <p class="mt-2 text-sm font-semibold">{{ availableProviderCount }} identifiers</p>
                  <p class="mt-1 text-[11px] text-muted-foreground">Across available sources</p>
                </div>
              </div>
              <p v-if="tmdbOverview" class="border-t border-border/70 px-5 py-4 text-sm leading-7 text-muted-foreground sm:px-7 sm:py-5">{{ tmdbOverview }}</p>
              <p v-else-if="result && !tmdbDetails" class="border-t border-border/70 px-5 py-4 text-xs leading-6 text-muted-foreground sm:px-7">TMDB metadata isn't available for this entity. Provider identifiers are still listed below.</p>
            </article>

            <section class="rounded-[1.75rem] border border-border/70 bg-card/65 p-5 backdrop-blur-xl sm:p-6">
              <div class="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">02 / Connections</p>
                  <h2 class="mt-1 text-lg font-semibold tracking-tight">External identifiers</h2>
                  <p class="mt-1 text-xs text-muted-foreground">Provider references normalized by VEBO.</p>
                </div>
                <span class="rounded-full border border-border/70 bg-background/60 px-3 py-1.5 text-[10px] font-semibold text-muted-foreground">{{ availableProviderCount }} available</span>
              </div>
              <div class="mt-5 grid gap-2 sm:grid-cols-2">
                <div v-for="item in providerIds" :key="item.provider" class="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/45 px-3.5 py-3 transition-colors hover:border-border hover:bg-background/80">
                  <span class="flex min-w-0 items-center gap-2.5">
                    <span class="size-1.5 shrink-0 rounded-full" :class="item.provider.toLowerCase().includes('imdb') ? 'bg-amber-400' : item.provider.toLowerCase().includes('tmdb') ? 'bg-rose-500' : 'bg-sky-500'" />
                    <span class="truncate text-xs font-medium capitalize text-muted-foreground">{{ item.provider }}</span>
                  </span>
                  <span class="min-w-0 break-all text-right font-mono text-xs font-semibold">{{ item.value ?? '—' }}</span>
                </div>
              </div>
            </section>

            <details class="group rounded-2xl border border-border/70 bg-card/55 p-4 backdrop-blur-xl sm:p-5">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold">
                <span>Raw normalized response</span>
                <span class="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground group-open:hidden">View JSON +</span>
                <span class="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground group-open:inline">Close −</span>
              </summary>
              <pre class="mt-4 max-h-96 overflow-auto rounded-xl border border-border/60 bg-background/70 p-4 text-[11px] leading-5 text-muted-foreground">{{ JSON.stringify(result, null, 2) }}</pre>
            </details>
          </template>
        </div>
      </section>

      <footer class="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-5 text-[10px] text-muted-foreground">
        <span>VEBO Studio · Wikibase explorer</span>
        <span>Data sourced from Wikidata and TMDB</span>
      </footer>
    </div>
  </main>
</template>