<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { ReelCrossWithProviders } from '#shared/reelcross/reelcross'
import type { WikidataIds, LookupId } from '#shared/reelcross/providers/wikibase/wikibase'
import { WIKIDATA_INSTANCE, WIKIDATA_SPARQL_ENDPOINT, WIKIDATA_SPARQL_USERAGENT } from '#shared/constants'

const route = useRoute()
const router = useRouter()
const reelcross = new ReelCrossWithProviders({
  wikibase: {
    instance: WIKIDATA_INSTANCE,
    sparqlEndpoint: WIKIDATA_SPARQL_ENDPOINT,
    userAgent: WIKIDATA_SPARQL_USERAGENT,
  },
})
const titles = reelcross.titles
const tmdb = useTMDB()
const routeType = String(route.params.type ?? '')
const provider = ref<'imdb' | 'tmdb'>(routeType === 'imdb' ? 'imdb' : 'tmdb')
const type = ref<'movie' | 'tv'>(routeType === 'shows' ? 'tv' : 'movie')
const id = ref(String(route.params.id ?? 'tt0137523'))
const pending = ref(false)
const detailsPending = ref(false)
const error = ref<string | null>(null)
const results = ref<Array<{ wikibase: WikidataIds }>>([])
const selectedIndex = ref(0)
const result = computed(() => results.value[selectedIndex.value]?.wikibase ?? null)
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
  void lookup()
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
  if (pending.value || !id.value.trim()) return
  pending.value = true
  error.value = null
  results.value = []
  selectedIndex.value = 0
  tmdbDetails.value = null
  const lookupId = id.value.trim()
  const routeSegment = provider.value === 'imdb' ? 'imdb' : type.value === 'movie' ? 'movies' : 'shows'
  const targetPath = '/wikibase/' + routeSegment + '/' + encodeURIComponent(lookupId)
  try {
    if (route.path !== targetPath) await router.replace(targetPath)
    const input: LookupId = provider.value === 'imdb'
      ? { provider: 'imdb', id: lookupId }
      : { provider: 'tmdb', id: lookupId, type: type.value }
    const matches = await titles.resolve(input) as Array<{ wikibase: WikidataIds }>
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

watch(
  () => [route.params.type, route.params.id] as const,
  ([nextType, nextId]) => {
    const nextTypeValue = String(nextType ?? '')
    const nextIdValue = String(nextId ?? '')
    if (!nextIdValue || (nextIdValue === id.value && nextTypeValue === (provider.value === 'imdb' ? 'imdb' : type.value === 'movie' ? 'movies' : 'shows'))) return
    provider.value = nextTypeValue === 'imdb' ? 'imdb' : 'tmdb'
    type.value = nextTypeValue === 'shows' ? 'tv' : 'movie'
    id.value = nextIdValue
    void lookup()
  },
)
const selectResult = async (index: number) => {
  selectedIndex.value = index
  error.value = null
  try { await loadTMDBDetails() }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Unable to load TMDB details.' }
}

const tmdbTitle = computed(() => tmdbDetails.value?.title || tmdbDetails.value?.name || null)
const tmdbOverview = computed(() => tmdbDetails.value?.overview || null)
const tmdbDate = computed(() => tmdbDetails.value?.release_date || tmdbDetails.value?.first_air_date || null)
const tmdbYear = computed(() => tmdbDate.value?.slice(0, 4) || null)
const tmdbPoster = computed(() => tmdbDetails.value?.poster_path ? 'https://image.tmdb.org/t/p/w500' + tmdbDetails.value.poster_path : null)
const tmdbBackdrop = computed(() => tmdbDetails.value?.backdrop_path ? 'https://image.tmdb.org/t/p/original' + tmdbDetails.value.backdrop_path : null)
const mediaTitle = computed(() => tmdbTitle.value || result.value?.wikidata || 'Untitled')
const mediaKind = computed(() => result.value?.type === 'tv' ? 'TV Series' : 'Movie')

type ProviderLink = { key: string; label: string; value: string; href: string; mark: string }
const providerLinks = computed<ProviderLink[]>(() => {
  const media = result.value
  if (!media) return []
  const links: ProviderLink[] = []
  const add = (key: string, label: string, value: string | null | undefined, href: string | null, mark: string) => {
    if (value && href) links.push({ key, label, value, href, mark })
  }
  add('imdb', 'IMDb', media.imdb, media.imdb ? 'https://www.imdb.com/title/' + media.imdb + '/' : null, 'IMDb')
  add('tmdb', 'TMDB', media.tmdb, media.tmdb ? 'https://www.themoviedb.org/' + (media.type === 'tv' ? 'tv' : 'movie') + '/' + media.tmdb : null, 'TMDB')
  add('netflix', 'Netflix', media.netflix, media.netflix ? 'https://www.netflix.com/title/' + media.netflix : null, 'N')
  add('trakt', 'Trakt', media.traktSlug, media.traktSlug ? 'https://trakt.tv/' + (media.type === 'tv' ? 'shows' : 'movies') + '/' + media.traktSlug : null, 'T')
  add('tvmaze', 'TVmaze', media.tvmaze, media.tvmaze ? 'https://www.tvmaze.com/shows/' + media.tvmaze : null, 'TV')
  add('tvdb', 'TheTVDB', media.tvdb, media.tvdb ? 'https://thetvdb.com/dereferrer/series/' + media.tvdb : null, 'TVDB')
  const animeProviders = [
    { key: 'mal', label: 'MyAnimeList', values: media.mal, base: 'https://myanimelist.net/anime/', mark: 'MAL' },
    { key: 'anilist', label: 'AniList', values: media.anilist, base: 'https://anilist.co/anime/', mark: 'AL' },
    { key: 'kitsu', label: 'Kitsu', values: media.kitsu, base: 'https://kitsu.io/anime/', mark: 'K' },
    { key: 'anidb', label: 'AniDB', values: media.anidb, base: 'https://anidb.net/anime/', mark: 'AniDB' },
    { key: 'animeplanet', label: 'Anime-Planet', values: media.animeplanet, base: 'https://www.anime-planet.com/anime/', mark: 'AP' },
    { key: 'ann', label: 'Anime News Network', values: media.ann, base: 'https://www.animenewsnetwork.com/encyclopedia/anime.php?id=', mark: 'ANN' },
    { key: 'notifymoe', label: 'Notify.moe', values: media.notifymoe, base: 'https://notify.moe/anime/', mark: 'N' },
  ]
  for (const item of animeProviders) {
    for (const value of item.values) add(item.key + '-' + value, item.label, value, item.base + value, item.mark)
  }
  return links
})
const providerFields = computed(() => {
  if (!result.value) return []
  return Object.entries(result.value)
    .filter(([key, value]) => !['wikidata', 'relatedWikidata', 'wikipedia', 'type'].includes(key) && value != null && value !== '' && (!Array.isArray(value) || value.length))
    .map(([key, value]) => ({
      key,
      label: key.replace(/([A-Z])/g, ' $1').replace(/^./, char => char.toUpperCase()),
      value: Array.isArray(value) ? value.join(', ') : String(value),
    }))
})
</script>

<template>
  <main class="min-h-screen overflow-x-clip bg-black text-white selection:bg-white selection:text-black">
    <div class="pointer-events-none fixed inset-0 -z-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.055),transparent_48%)]" />
    <div class="relative mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-10">
      <header class="relative z-30 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 py-4">
        <NuxtLink to="/" class="flex shrink-0 items-center gap-2.5">
          <span class="flex size-9 items-center justify-center rounded-xl border border-white/15 bg-white text-sm font-black tracking-tighter text-black">V.</span>
          <span class="text-sm font-bold tracking-tight">VEBO</span>
        </NuxtLink>
        <span class="hidden items-center gap-2 text-[11px] text-white/45 sm:flex"><span class="size-1.5 rounded-full bg-white/70" /> Media index</span>
        <form class="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap" @submit.prevent="lookup">
          <div class="flex rounded-xl border border-white/15 bg-white/[0.045] p-1">
            <button v-for="item in ['imdb', 'tmdb']" :key="item" type="button" class="rounded-lg px-3 py-2 text-[11px] font-semibold uppercase transition" :class="provider === item ? 'bg-white text-black' : 'text-white/55 hover:text-white'" @click="provider = item">{{ item }}</button>
          </div>
          <select v-if="provider === 'tmdb'" v-model="type" aria-label="Media type" class="rounded-xl border border-white/15 bg-[#111] px-3 py-2 text-xs text-white">
            <option value="movie">Movie</option><option value="tv">TV series</option>
          </select>
          <div class="flex min-w-0 flex-1 gap-2 sm:w-[310px] sm:flex-none">
            <input v-model="id" :placeholder="provider === 'imdb' ? 'IMDb ID · tt0137523' : 'TMDB ID · 550'" class="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/[0.045] px-3.5 py-2.5 font-mono text-xs text-white outline-none placeholder:text-white/30 focus:border-white/40" autocomplete="off" spellcheck="false" required>
            <button type="submit" :disabled="pending || !id.trim()" class="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-black transition hover:bg-white/85 disabled:opacity-40">
              <svg v-if="pending" class="size-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity=".25" stroke-width="3"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
              <svg v-else class="size-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              {{ pending ? 'Finding' : 'Explore' }}
            </button>
          </div>
        </form>
      </header>

      <p v-if="error" role="alert" class="mt-4 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-xs text-white/80">{{ error }}</p>

      <section v-if="!result && !pending" class="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center py-16 text-center">
        <span class="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">VEBO · Media universe</span>
        <h1 class="mt-7 text-4xl font-semibold tracking-[-0.055em] sm:text-6xl">Stories, <span class="text-white/40">connected.</span></h1>
        <p class="mt-4 max-w-md text-sm leading-7 text-white/45">One title. Every catalog, connection and rabbit hole around it.</p>
        <div class="mt-10 flex flex-wrap justify-center gap-2 text-[10px] text-white/35">
          <span class="rounded-full border border-white/10 px-3 py-1.5">Movies</span><span class="rounded-full border border-white/10 px-3 py-1.5">TV</span><span class="rounded-full border border-white/10 px-3 py-1.5">Anime</span><span class="rounded-full border border-white/10 px-3 py-1.5">K-drama</span>
        </div>
      </section>

      <section v-if="pending" aria-label="Loading media" aria-live="polite" class="space-y-8 pt-6">
        <div class="relative -mx-4 h-[440px] overflow-hidden bg-[#101010] sm:mx-0 sm:rounded-[2rem]">
          <div class="absolute inset-0 animate-pulse bg-gradient-to-r from-[#101010] via-[#1b1b1b] to-[#101010]" />
          <div class="absolute inset-x-0 bottom-0 space-y-4 p-6 sm:p-12">
            <div class="h-5 w-24 animate-pulse rounded-full bg-white/10" />
            <div class="h-12 max-w-xl animate-pulse rounded-xl bg-white/10 sm:h-16" />
            <div class="h-4 max-w-md animate-pulse rounded-full bg-white/10" />
            <div class="flex gap-3 pt-2"><div class="h-10 w-28 animate-pulse rounded-xl bg-white/10" /><div class="h-10 w-28 animate-pulse rounded-xl bg-white/10" /></div>
          </div>
        </div>
        <div class="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
          <div class="hidden aspect-[2/3] animate-pulse rounded-2xl bg-[#171717] sm:block" />
          <div class="space-y-4"><div class="h-6 w-40 animate-pulse rounded-lg bg-[#171717]" /><div class="h-4 w-full max-w-3xl animate-pulse rounded-lg bg-[#171717]" /><div class="h-4 w-5/6 max-w-2xl animate-pulse rounded-lg bg-[#171717]" /><div class="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4"><div v-for="n in 4" :key="n" class="h-20 animate-pulse rounded-2xl bg-[#171717]" /></div></div>
        </div>
      </section>

      <template v-if="result">
        <div v-if="results.length > 1" class="mb-4 flex flex-wrap items-center gap-2 pt-5">
          <span class="mr-2 text-xs text-white/40">Multiple matches</span>
          <button v-for="(item, index) in results" :key="item.wikidata" type="button" class="rounded-full border px-3 py-1.5 font-mono text-[11px] transition" :class="selectedIndex === index ? 'border-white bg-white text-black' : 'border-white/15 bg-white/[0.04] text-white/55'" :aria-pressed="selectedIndex === index" @click="selectResult(index)">{{ item.wikidata }}</button>
        </div>

        <section class="relative isolate -mx-4 mt-5 min-h-[560px] overflow-hidden bg-[#080808] sm:mx-0 sm:rounded-[2rem]">
          <div v-if="tmdbBackdrop" class="absolute inset-0 -z-20 overflow-hidden"><img :src="tmdbBackdrop" alt="" class="h-full w-full object-cover opacity-75 will-change-transform" :style="backdropStyle"></div>
          <div class="absolute inset-0 -z-10 bg-gradient-to-r from-black/95 via-black/65 to-black/20" />
          <div class="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/15 to-black/25" />
          <div class="relative flex min-h-[560px] items-end px-5 pb-12 pt-28 sm:px-10 sm:pb-14 lg:px-16">
            <div class="max-w-4xl text-white">
              <div class="mb-5 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/70">
                <span class="rounded-full border border-white/25 bg-black/25 px-3 py-1.5 backdrop-blur-xl">{{ mediaKind }}</span>
                <span v-if="tmdbYear">{{ tmdbYear }}</span><span v-if="tmdbYear" class="text-white/35">·</span><span>VEBO collection</span>
              </div>
              <h1 class="max-w-4xl text-4xl font-semibold leading-[1.04] tracking-[-0.055em] sm:text-6xl lg:text-7xl">{{ mediaTitle }}</h1>
              <p v-if="tmdbOverview" class="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">{{ tmdbOverview }}</p>
              <p v-else class="mt-5 max-w-xl text-sm leading-7 text-white/55">A story connected across the world's entertainment catalogs.</p>
              <div class="mt-7 flex flex-wrap items-center gap-3">
                <a v-if="result.netflix" :href="'https://www.netflix.com/title/' + result.netflix" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-black transition hover:bg-white/85">
                  <svg viewBox="0 0 24 24" class="size-4" aria-hidden="true"><path fill="#E50914" d="M5 2h4.2l5.6 14.1V2H19v20h-4.1L9.2 7.8V22H5z"/></svg> Open on Netflix
                </a>
                <a :href="'https://www.wikidata.org/wiki/' + result.wikidata" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-black/25 px-4 py-3 text-xs font-semibold text-white backdrop-blur-xl transition hover:bg-white/10">
                  <svg viewBox="0 0 24 24" class="size-4" fill="none" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8M8 12h5M8 15h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg> Wikidata
                </a>
              </div>
            </div>
          </div>
        </section>

        <section class="relative z-10 mx-auto -mt-8 grid max-w-6xl gap-7 px-1 sm:grid-cols-[170px_minmax(0,1fr)] sm:px-6 lg:grid-cols-[210px_minmax(0,1fr)]">
          <div class="mx-auto w-36 sm:mx-0 sm:w-full">
            <div class="overflow-hidden rounded-2xl border border-white/15 bg-[#111]">
              <img v-if="tmdbPoster" :src="tmdbPoster" :alt="mediaTitle + ' poster'" class="aspect-[2/3] w-full object-cover">
              <div v-else class="flex aspect-[2/3] items-center justify-center bg-[#111] text-xs text-white/35">Poster unavailable</div>
            </div>
            <p class="mt-3 text-center text-[10px] text-white/30 sm:text-left">POSTER ARTWORK · TMDB</p>
          </div>

          <div class="min-w-0 space-y-9 pt-1 sm:pt-9">
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div><p class="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">The title</p><h2 class="mt-1 text-2xl font-semibold tracking-tight">{{ mediaTitle }}</h2><p class="mt-1 text-xs text-white/40">A single story, linked across multiple catalogs.</p></div>
              <div class="rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-right backdrop-blur-xl"><p class="font-mono text-sm font-semibold">{{ result.wikidata }}</p><p class="mt-0.5 text-[9px] uppercase tracking-wider text-white/35">Wikidata entity</p></div>
            </div>

            <div v-if="detailsPending" class="grid grid-cols-2 gap-3 sm:grid-cols-4"><div v-for="n in 4" :key="n" class="h-[76px] animate-pulse rounded-2xl bg-[#171717]" /></div>
            <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p class="text-[10px] text-white/40">Release</p><p class="mt-2 text-sm font-semibold">{{ tmdbYear || 'Not listed' }}</p></div>
              <div class="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p class="text-[10px] text-white/40">Media type</p><p class="mt-2 text-sm font-semibold">{{ mediaKind }}</p></div>
              <div class="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p class="text-[10px] text-white/40">Catalog links</p><p class="mt-2 text-sm font-semibold">{{ providerLinks.length }}</p></div>
              <div class="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p class="text-[10px] text-white/40">Related entities</p><p class="mt-2 text-sm font-semibold">{{ result.relatedWikidata.length }}</p></div>
            </div>

            <section v-if="providerLinks.length" class="space-y-4">
              <div class="flex items-end justify-between gap-3"><div><h3 class="text-lg font-semibold tracking-tight">Explore across platforms</h3><p class="mt-1 text-xs text-white/40">Jump straight into the original catalog entry.</p></div><span class="text-[10px] text-white/35">{{ providerLinks.length }} links</span></div>
              <div class="grid gap-2 sm:grid-cols-2">
                <a v-for="link in providerLinks" :key="link.key" :href="link.href" target="_blank" rel="noopener noreferrer" class="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.07]">
                  <span class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black text-[10px] font-black tracking-tight text-white">
                    <svg v-if="link.key === 'netflix'" viewBox="0 0 24 24" class="size-5" aria-label="Netflix"><path fill="#E50914" d="M5 2h4.2l5.6 14.1V2H19v20h-4.1L9.2 7.8V22H5z"/></svg>
                    <svg v-else-if="link.key === 'imdb'" viewBox="0 0 42 24" class="w-8" aria-label="IMDb"><rect width="42" height="24" rx="4" fill="#F5C518"/><text x="21" y="16.5" fill="#111" font-size="11" font-weight="900" text-anchor="middle">IMDb</text></svg>
                    <svg v-else-if="link.key === 'tmdb'" viewBox="0 0 24 24" class="size-5" aria-label="TMDB"><path fill="#01B4E4" d="M12 1.8 22 7v10L12 22.2 2 17V7z"/><path fill="#fff" d="m7 7 5 2.7L17 7v10l-5 2.7L7 17z"/></svg>
                    <svg v-else-if="link.key.startsWith('mal-')" viewBox="0 0 24 24" class="size-5" aria-label="MyAnimeList"><path fill="#2E51A2" d="M4 3h4l4 7 4-7h4v18h-4V10l-4 6-4-6v11H4z"/></svg>
                    <svg v-else-if="link.key.startsWith('anilist-')" viewBox="0 0 24 24" class="size-5" aria-label="AniList"><path fill="#02A9FF" d="M12 2 2 21h5l5-10 5 10h5z"/></svg>
                    <svg v-else-if="link.key.startsWith('kitsu-')" viewBox="0 0 24 24" class="size-5" aria-label="Kitsu"><path fill="#F75279" d="M4 3h4v7l7-7h5l-8 8 8 10h-5l-5-7-2 2v5H4z"/></svg>
                    <svg v-else-if="link.key.startsWith('trakt')" viewBox="0 0 24 24" class="size-5" aria-label="Trakt"><path fill="#ED1C24" d="M4 3h16v5H14v13H9V8H4z"/></svg>
                    <svg v-else-if="link.key.startsWith('tvmaze')" viewBox="0 0 24 24" class="size-5" aria-label="TVmaze"><path fill="currentColor" d="M4 4h16v4H4zm0 6h7v4H4zm0 6h16v4H4z"/></svg>
                    <svg v-else viewBox="0 0 24 24" class="size-5" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                  </span>
                  <span class="min-w-0 flex-1"><span class="block text-xs font-semibold">{{ link.label }}</span><span class="mt-1 block truncate font-mono text-[10px] text-white/40">{{ link.value }}</span></span>
                  <svg viewBox="0 0 24 24" class="size-4 shrink-0 text-white/35 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" fill="none" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </a>
              </div>
            </section>

            <section v-if="result.wikipedia.en || result.wikipedia.ar" class="space-y-3">
              <div><h3 class="text-lg font-semibold tracking-tight">Read more</h3><p class="mt-1 text-xs text-white/40">Wikipedia articles connected to this Wikidata entry.</p></div>
              <div class="flex flex-wrap gap-2">
                <a v-if="result.wikipedia.en" :href="result.wikipedia.en" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs transition hover:border-white/25 hover:bg-white/[0.08]"><svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.8 9h-3.1a15.7 15.7 0 0 0-1.2-5 8.03 8.03 0 0 1 4.3 5ZM12 4.1c.9 1.2 1.7 3.7 1.9 6.9h-3.8c.2-3.2 1-5.7 1.9-6.9ZM4.2 13h3.1c.2 1.8.6 3.5 1.2 5a8.03 8.03 0 0 1-4.3-5Zm3.1-2H4.2a8.03 8.03 0 0 1 4.3-5c-.6 1.5-1 3.2-1.2 5Zm4.7 8.9c-.9-1.2-1.7-3.7-1.9-6.9h3.8c-.2 3.2-1 5.7-1.9 6.9Zm2.5-1.9c.6-1.5 1-3.2 1.2-5h3.1a8.03 8.03 0 0 1-4.3 5Z"/></svg> English Wikipedia ↗</a>
                <a v-if="result.wikipedia.ar" :href="result.wikipedia.ar" target="_blank" rel="noopener noreferrer" lang="ar" dir="rtl" class="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs transition hover:border-white/25 hover:bg-white/[0.08]"><svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2.1c.9 1.2 1.7 3.7 1.9 6.9h-3.8c.2-3.2 1-5.7 1.9-6.9ZM4.2 13h3.1c.2 1.8.6 3.5 1.2 5a8.03 8.03 0 0 1-4.3-5Zm0-2a8.03 8.03 0 0 1 4.3-5c-.6 1.5-1 3.2-1.2 5Zm7.8 8.9c-.9-1.2-1.7-3.7-1.9-6.9h3.8c-.2 3.2-1 5.7-1.9 6.9Zm2.5-1.9c.6-1.5 1-3.2 1.2-5h3.1a8.03 8.03 0 0 1-4.3 5Zm1.2-7c-.2-1.8-.6-3.5-1.2-5a8.03 8.03 0 0 1 4.3 5z"/></svg> ويكيبيديا العربية ↗</a>
              </div>
            </section>

            <section v-if="result.relatedWikidata.length" class="space-y-3">
              <h3 class="text-lg font-semibold tracking-tight">Related entries</h3>
              <div class="flex flex-wrap gap-2"><a v-for="qid in result.relatedWikidata" :key="qid" :href="'https://www.wikidata.org/wiki/' + qid" target="_blank" rel="noopener noreferrer" class="rounded-full border border-white/10 bg-white/[0.035] px-3 py-2 font-mono text-[11px] text-white/55 transition hover:border-white/25 hover:text-white">{{ qid }} ↗</a></div>
            </section>

            <details class="group rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold"><span>Raw catalog data</span><span class="text-white/35 group-open:hidden">Show +</span><span class="hidden text-white/35 group-open:inline">Hide −</span></summary>
              <div class="mt-4 grid gap-2 sm:grid-cols-2"><div v-for="field in providerFields" :key="field.key" class="min-w-0 rounded-xl bg-white/[0.035] px-3 py-2.5"><p class="text-[10px] text-white/40">{{ field.label }}</p><p class="mt-1 break-all font-mono text-xs">{{ field.value }}</p></div></div>
              <pre class="mt-4 max-h-80 overflow-auto rounded-xl bg-black p-3 text-[10px] leading-5 text-white/45">{{ JSON.stringify(result, null, 2) }}</pre>
            </details>
          </div>
        </section>
      </template>

      <footer class="mt-16 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[10px] text-white/30">
        <span>VEBO · Stories, connected.</span><span>Identifiers from Wikidata · Artwork and metadata from TMDB</span>
      </footer>
    </div>
  </main>
</template>