<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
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
const detailsPending = ref(false)
const error = ref<string | null>(null)
const results = ref<WikidataIds[]>([])
const selectedIndex = ref(0)
const result = computed(() => results.value[selectedIndex.value] ?? null)
const tmdbDetails = ref<any>(null)

const scrollY = ref(0)
const reduceMotion = ref(false)
let motionQuery: MediaQueryList | undefined
const updateMotion = () => {
  reduceMotion.value = Boolean(motionQuery?.matches)
  if (reduceMotion.value) scrollY.value = 0
}
const updateScroll = () => {
  if (!reduceMotion.value) scrollY.value = window.scrollY
}
onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  updateMotion()
  motionQuery.addEventListener?.('change', updateMotion)
  window.addEventListener('scroll', updateScroll, { passive: true })
  updateScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScroll)
  motionQuery?.removeEventListener?.('change', updateMotion)
})
const backdropStyle = computed(() => ({
  transform: reduceMotion.value ? 'none' : 'translate3d(0, ' + Math.min(scrollY.value * 0.28, 190) + 'px, 0) scale(1.08)',
}))

const loadTMDBDetails = async () => {
  tmdbDetails.value = null
  if (!result.value?.tmdb || !result.value.type) return
  detailsPending.value = true
  try {
    const tmdbId = Number(result.value.tmdb)
    tmdbDetails.value = result.value.type === 'movie'
      ? await tmdb.movies.details({ movie_id: tmdbId })
      : await tmdb.tv_series.details({ series_id: tmdbId })
  }
  finally {
    detailsPending.value = false
  }
}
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
      : { provider: 'tmdb' as const, id: id.value.trim(), type: type.value }
    const matches = await resolveMany(wikibase, [input])
    if (!matches.length) throw new Error('No Wikidata match found.')
    results.value = matches
    await loadTMDBDetails()
  }
  catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Something went wrong.'
  }
  finally {
    pending.value = false
  }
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

const tmdbTitle = computed(() => tmdbDetails.value?.title || tmdbDetails.value?.name || null)
const tmdbOverview = computed(() => tmdbDetails.value?.overview || null)
const tmdbDate = computed(() => tmdbDetails.value?.release_date || tmdbDetails.value?.first_air_date || null)
const tmdbYear = computed(() => tmdbDate.value?.slice(0, 4) || null)
const tmdbPoster = computed(() => tmdbDetails.value?.poster_path ? 'https://image.tmdb.org/t/p/w500' + tmdbDetails.value.poster_path : null)
const tmdbBackdrop = computed(() => tmdbDetails.value?.backdrop_path ? 'https://image.tmdb.org/t/p/original' + tmdbDetails.value.backdrop_path : null)
const mediaTitle = computed(() => tmdbTitle.value || result.value?.wikidata || 'Untitled')
const mediaKind = computed(() => result.value?.type === 'tv' ? 'TV Series' : 'Movie')

type ProviderLink = { key: string; label: string; mark: string; value: string; href: string; tone: string }
const providerLinks = computed<ProviderLink[]>(() => {
  const media = result.value
  if (!media) return []
  const links: ProviderLink[] = []
  const add = (key: string, label: string, mark: string, value: string | null | undefined, href: string | null, tone: string) => {
    if (value && href) links.push({ key, label, mark, value, href, tone })
  }
  add('imdb', 'IMDb', 'IMDb', media.imdb, media.imdb ? 'https://www.imdb.com/title/' + media.imdb + '/' : null, 'bg-amber-400/15 text-amber-500')
  add('tmdb', 'TMDB', 'TMDB', media.tmdb, media.tmdb ? 'https://www.themoviedb.org/' + (media.type === 'tv' ? 'tv' : 'movie') + '/' + media.tmdb : null, 'bg-sky-500/15 text-sky-500')
  add('netflix', 'Netflix', 'N', media.netflix, media.netflix ? 'https://www.netflix.com/title/' + media.netflix : null, 'bg-red-500/10 text-red-500')
  add('trakt', 'Trakt', 'trakt', media.traktSlug, media.traktSlug ? 'https://trakt.tv/' + (media.type === 'tv' ? 'shows' : 'movies') + '/' + media.traktSlug : null, 'bg-red-500/10 text-red-400')
  add('tvmaze', 'TVmaze', 'TV', media.tvmaze, media.tvmaze ? 'https://www.tvmaze.com/shows/' + media.tvmaze : null, 'bg-orange-500/10 text-orange-500')
  add('tvdb', 'TheTVDB', 'TVDB', media.tvdb, media.tvdb ? 'https://thetvdb.com/dereferrer/series/' + media.tvdb : null, 'bg-blue-500/10 text-blue-500')
  const animeProviders = [
    { key: 'mal', label: 'MyAnimeList', mark: 'MAL', values: media.mal, base: 'https://myanimelist.net/anime/', tone: 'bg-indigo-500/10 text-indigo-500' },
    { key: 'anilist', label: 'AniList', mark: 'AL', values: media.anilist, base: 'https://anilist.co/anime/', tone: 'bg-blue-500/10 text-blue-500' },
    { key: 'kitsu', label: 'Kitsu', mark: 'K', values: media.kitsu, base: 'https://kitsu.io/anime/', tone: 'bg-violet-500/10 text-violet-500' },
    { key: 'anidb', label: 'AniDB', mark: 'AniDB', values: media.anidb, base: 'https://anidb.net/anime/', tone: 'bg-orange-500/10 text-orange-500' },
    { key: 'animeplanet', label: 'Anime-Planet', mark: 'AP', values: media.animeplanet, base: 'https://www.anime-planet.com/anime/', tone: 'bg-teal-500/10 text-teal-500' },
    { key: 'ann', label: 'Anime News Network', mark: 'ANN', values: media.ann, base: 'https://www.animenewsnetwork.com/encyclopedia/anime.php?id=', tone: 'bg-sky-500/10 text-sky-500' },
    { key: 'notifymoe', label: 'Notify.moe', mark: 'N', values: media.notifymoe, base: 'https://notify.moe/anime/', tone: 'bg-pink-500/10 text-pink-500' },
  ]
  for (const item of animeProviders) {
    for (const value of item.values) add(item.key + '-' + value, item.label, item.mark, value, item.base + value, item.tone)
  }
  return links
})
const providerFields = computed(() => {
  if (!result.value) return []
  return Object.entries(result.value)
    .filter(([key, value]) => !['wikidata', 'relatedWikidata', 'type'].includes(key) && value != null && value !== '' && (!Array.isArray(value) || value.length))
    .map(([key, value]) => ({
      key,
      label: key.replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase()),
      value: Array.isArray(value) ? value.join(', ') : String(value),
    }))
})
</script>

<template>
  <main class="min-h-screen overflow-x-clip bg-background">
    <div class="pointer-events-none fixed inset-x-0 top-0 -z-0 h-[520px] overflow-hidden">
      <div class="absolute -left-40 -top-48 size-[480px] rounded-full bg-sky-500/[0.06] blur-[110px]" />
      <div class="absolute -right-40 -top-40 size-[520px] rounded-full bg-rose-500/[0.05] blur-[120px]" />
    </div>

    <div class="relative mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-10">
      <header class="relative z-20 flex items-center justify-between py-5">
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <span class="flex size-9 items-center justify-center rounded-xl border border-border/70 bg-card/75 text-sm font-black tracking-tighter text-primary backdrop-blur-xl">V.</span>
          <span class="text-sm font-bold tracking-tight">VEBO</span>
        </NuxtLink>
        <div class="flex items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1.5 text-[11px] text-muted-foreground backdrop-blur-xl">
          <span class="size-1.5 rounded-full bg-emerald-500" /> Media universe
        </div>
      </header>

      <section v-if="!result && !pending" class="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center py-16 text-center">
        <span class="rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground backdrop-blur-xl">VEBO · Media index</span>
        <h1 class="mt-6 text-4xl font-semibold tracking-[-0.05em] sm:text-6xl">Every story has a <span class="text-muted-foreground">universe.</span></h1>
        <p class="mt-4 max-w-lg text-sm leading-7 text-muted-foreground">Explore a movie, series or anime across the platforms and databases that know it.</p>
        <form class="mt-9 w-full max-w-xl rounded-[1.75rem] border border-border/70 bg-card/65 p-3 text-left shadow-sm backdrop-blur-2xl sm:p-4" @submit.prevent="lookup">
          <div class="flex flex-wrap gap-2">
            <button v-for="item in ['imdb', 'tmdb']" :key="item" type="button" class="rounded-full px-4 py-2 text-xs font-semibold capitalize transition" :class="provider === item ? 'bg-foreground text-background' : 'bg-muted/70 text-muted-foreground hover:text-foreground'" @click="provider = item">{{ item }}</button>
            <select v-if="provider === 'tmdb'" v-model="type" aria-label="Media type" class="rounded-full border border-border/70 bg-background/70 px-3 py-2 text-xs">
              <option value="movie">Movie</option><option value="tv">TV series</option>
            </select>
          </div>
          <div class="mt-3 flex gap-2">
            <input v-model="id" :placeholder="provider === 'imdb' ? 'Enter IMDb ID · tt0137523' : 'Enter TMDB ID · 550'" class="min-w-0 flex-1 rounded-xl border border-border/70 bg-background/70 px-4 py-3.5 font-mono text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-primary/40" autocomplete="off" spellcheck="false" required>
            <button type="submit" :disabled="pending || !id.trim()" class="rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-85 disabled:opacity-50">Explore ↗</button>
          </div>
          <p v-if="error" role="alert" class="px-2 pt-3 text-xs text-destructive">{{ error }}</p>
        </form>
      </section>

      <section v-if="pending" aria-label="Loading media" aria-live="polite" class="space-y-8">
        <div class="relative -mx-4 h-[440px] overflow-hidden bg-muted/50 sm:mx-0 sm:rounded-[2rem]">
          <div class="absolute inset-0 animate-pulse bg-gradient-to-r from-muted via-muted/50 to-muted" />
          <div class="absolute inset-x-0 bottom-0 space-y-4 p-6 sm:p-12">
            <div class="h-5 w-24 animate-pulse rounded-full bg-foreground/10" />
            <div class="h-12 max-w-xl animate-pulse rounded-xl bg-foreground/10 sm:h-16" />
            <div class="h-4 max-w-md animate-pulse rounded-full bg-foreground/10" />
            <div class="flex gap-3 pt-2"><div class="h-10 w-28 animate-pulse rounded-xl bg-foreground/10" /><div class="h-10 w-28 animate-pulse rounded-xl bg-foreground/10" /></div>
          </div>
        </div>
        <div class="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
          <div class="hidden aspect-[2/3] animate-pulse rounded-2xl bg-muted sm:block" />
          <div class="space-y-4">
            <div class="h-6 w-40 animate-pulse rounded-lg bg-muted" />
            <div class="h-4 w-full max-w-3xl animate-pulse rounded-lg bg-muted" />
            <div class="h-4 w-5/6 max-w-2xl animate-pulse rounded-lg bg-muted" />
            <div class="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4"><div v-for="n in 4" :key="n" class="h-20 animate-pulse rounded-2xl bg-muted" /></div>
          </div>
        </div>
      </section>

      <template v-if="result">
        <div v-if="results.length > 1" class="mb-4 flex flex-wrap items-center gap-2">
          <span class="mr-2 text-xs text-muted-foreground">Multiple matches</span>
          <button v-for="(item, index) in results" :key="item.wikidata" type="button" class="rounded-full border px-3 py-1.5 font-mono text-[11px] transition" :class="selectedIndex === index ? 'border-primary/40 bg-primary/10' : 'border-border bg-card/60 text-muted-foreground'" :aria-pressed="selectedIndex === index" @click="selectResult(index)">{{ item.wikidata }}</button>
        </div>

        <section class="relative isolate -mx-4 min-h-[540px] overflow-hidden bg-neutral-950 sm:mx-0 sm:rounded-[2rem]">
          <div v-if="tmdbBackdrop" class="absolute inset-0 -z-20 overflow-hidden">
            <img :src="tmdbBackdrop" alt="" class="h-full w-full object-cover opacity-75 will-change-transform" :style="backdropStyle">
          </div>
          <div class="absolute inset-0 -z-10 bg-gradient-to-r from-black/95 via-black/65 to-black/20" />
          <div class="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/15 to-black/25" />
          <div class="relative flex min-h-[540px] items-end px-5 pb-10 pt-28 sm:px-10 sm:pb-12 lg:px-16">
            <div class="max-w-4xl text-white">
              <div class="mb-5 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75">
                <span class="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-xl">{{ mediaKind }}</span>
                <span v-if="tmdbYear">{{ tmdbYear }}</span><span v-if="tmdbYear" class="text-white/40">·</span><span>VEBO collection</span>
              </div>
              <h1 class="max-w-4xl text-4xl font-semibold leading-[1.04] tracking-[-0.05em] sm:text-6xl lg:text-7xl">{{ mediaTitle }}</h1>
              <p v-if="tmdbOverview" class="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">{{ tmdbOverview }}</p>
              <p v-else class="mt-5 max-w-xl text-sm leading-7 text-white/60">A story connected across the world's entertainment catalogs.</p>
              <div class="mt-7 flex flex-wrap items-center gap-3">
                <a v-if="result.netflix" :href="'https://www.netflix.com/title/' + result.netflix" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-black transition hover:bg-white/90"><span class="text-base font-black text-red-600">N</span> Open on Netflix ↗</a>
                <a :href="'https://www.wikidata.org/wiki/' + result.wikidata" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-xs font-semibold text-white backdrop-blur-xl transition hover:bg-white/20">Wikidata ↗</a>
              </div>
            </div>
          </div>
        </section>

        <section class="relative z-10 mx-auto -mt-8 grid max-w-6xl gap-7 px-1 sm:grid-cols-[170px_minmax(0,1fr)] sm:px-6 lg:grid-cols-[210px_minmax(0,1fr)]">
          <div class="mx-auto w-36 sm:mx-0 sm:w-full">
            <div class="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xl shadow-black/10">
              <img v-if="tmdbPoster" :src="tmdbPoster" :alt="mediaTitle + ' poster'" class="aspect-[2/3] w-full object-cover">
              <div v-else class="flex aspect-[2/3] items-center justify-center bg-muted text-xs text-muted-foreground">Poster unavailable</div>
            </div>
            <p class="mt-3 text-center text-[10px] text-muted-foreground sm:text-left">POSTER ARTWORK · TMDB</p>
          </div>

          <div class="min-w-0 space-y-8 pt-1 sm:pt-9">
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Discover the connections</p>
                <h2 class="mt-1 text-2xl font-semibold tracking-tight">{{ mediaTitle }}</h2>
                <p class="mt-1 text-xs text-muted-foreground">A single title, linked across multiple catalogs.</p>
              </div>
              <div class="rounded-xl border border-border/70 bg-card/65 px-3.5 py-2.5 text-right backdrop-blur-xl">
                <p class="font-mono text-sm font-semibold">{{ result.wikidata }}</p><p class="mt-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">Wikidata entity</p>
              </div>
            </div>

            <div v-if="detailsPending" class="grid grid-cols-2 gap-3 sm:grid-cols-4"><div v-for="n in 4" :key="n" class="h-[76px] animate-pulse rounded-2xl bg-muted/80" /></div>
            <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="rounded-2xl border border-border/60 bg-card/60 p-4"><p class="text-[10px] text-muted-foreground">Release</p><p class="mt-2 text-sm font-semibold">{{ tmdbYear || 'Not listed' }}</p></div>
              <div class="rounded-2xl border border-border/60 bg-card/60 p-4"><p class="text-[10px] text-muted-foreground">Media type</p><p class="mt-2 text-sm font-semibold">{{ mediaKind }}</p></div>
              <div class="rounded-2xl border border-border/60 bg-card/60 p-4"><p class="text-[10px] text-muted-foreground">Catalog links</p><p class="mt-2 text-sm font-semibold">{{ providerLinks.length }}</p></div>
              <div class="rounded-2xl border border-border/60 bg-card/60 p-4"><p class="text-[10px] text-muted-foreground">Related entities</p><p class="mt-2 text-sm font-semibold">{{ result.relatedWikidata.length }}</p></div>
            </div>

            <section v-if="providerLinks.length" class="space-y-4">
              <div class="flex items-end justify-between gap-3"><div><h3 class="text-lg font-semibold tracking-tight">Find it across platforms</h3><p class="mt-1 text-xs text-muted-foreground">Open this title directly in its catalog.</p></div><span class="text-[10px] text-muted-foreground">{{ providerLinks.length }} links</span></div>
              <div class="grid gap-2 sm:grid-cols-2">
                <a v-for="link in providerLinks" :key="link.key" :href="link.href" target="_blank" rel="noopener noreferrer" class="group flex min-w-0 items-center gap-3 rounded-2xl border border-border/60 bg-card/55 p-3.5 backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-border hover:bg-card">
                  <span class="flex size-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-black tracking-tight" :class="link.tone">{{ link.mark }}</span>
                  <span class="min-w-0 flex-1"><span class="block text-xs font-semibold">{{ link.label }}</span><span class="mt-1 block truncate font-mono text-[10px] text-muted-foreground">{{ link.value }}</span></span>
                  <span class="text-sm text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true">↗</span>
                </a>
              </div>
            </section>

            <section v-if="result.relatedWikidata.length" class="space-y-3">
              <h3 class="text-lg font-semibold tracking-tight">Related entries</h3>
              <div class="flex flex-wrap gap-2"><a v-for="qid in result.relatedWikidata" :key="qid" :href="'https://www.wikidata.org/wiki/' + qid" target="_blank" rel="noopener noreferrer" class="rounded-full border border-border/70 bg-card/60 px-3 py-2 font-mono text-[11px] text-muted-foreground transition hover:bg-muted hover:text-foreground">{{ qid }} ↗</a></div>
            </section>

            <details class="group rounded-2xl border border-border/60 bg-card/45 p-4 backdrop-blur-xl">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold"><span>Catalog data</span><span class="text-muted-foreground group-open:hidden">Show details +</span><span class="text-muted-foreground group-open:inline">Hide −</span></summary>
              <div class="mt-4 grid gap-2 sm:grid-cols-2"><div v-for="field in providerFields" :key="field.key" class="min-w-0 rounded-xl bg-muted/40 px-3 py-2.5"><p class="text-[10px] text-muted-foreground">{{ field.label }}</p><p class="mt-1 break-all font-mono text-xs">{{ field.value }}</p></div></div>
              <pre class="mt-4 max-h-80 overflow-auto rounded-xl bg-background/70 p-3 text-[10px] leading-5 text-muted-foreground">{{ JSON.stringify(result, null, 2) }}</pre>
            </details>
          </div>
        </section>
        <p v-if="error" role="alert" class="mx-auto mt-8 max-w-6xl rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{{ error }}</p>
      </template>

      <footer class="mt-16 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-5 text-[10px] text-muted-foreground">
        <span>VEBO · Stories, connected.</span><span>Catalog identifiers from Wikidata · Artwork and metadata from TMDB</span>
      </footer>
    </div>
  </main>
</template>