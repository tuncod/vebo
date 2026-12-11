<script setup lang="ts">
const router = useRouter()
const provider = ref<'imdb' | 'tmdb'>('imdb')
const type = ref<'movie' | 'tv'>('movie')
const id = ref('tt0137523')
const pending = ref(false)

const explore = async () => {
  const value = id.value.trim()
  if (!value || pending.value) return
  pending.value = true
  const segment = provider.value === 'imdb' ? 'imdb' : type.value === 'movie' ? 'movies' : 'shows'
  try {
    await router.push('/wikibase/' + segment + '/' + encodeURIComponent(value))
  }
  finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center overflow-hidden bg-black px-5 py-16 text-white selection:bg-white selection:text-black">
    <div class="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.07),transparent_55%)]" />
    <section class="relative w-full max-w-2xl text-center">
      <NuxtLink to="/" class="inline-flex items-center gap-2.5 text-sm font-bold tracking-tight">
        <span class="flex size-9 items-center justify-center rounded-xl border border-white/15 bg-white text-sm font-black tracking-tighter text-black">V.</span>
        VEBO
      </NuxtLink>
      <p class="mx-auto mt-12 w-fit rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">ReelCross · Wikibase</p>
      <h1 class="mt-7 text-4xl font-semibold tracking-[-0.055em] sm:text-6xl">Stories, <span class="text-white/40">connected.</span></h1>
      <p class="mx-auto mt-4 max-w-md text-sm leading-7 text-white/45">Resolve a catalog ID and explore the Wikidata connections behind it.</p>

      <form class="mx-auto mt-10 flex max-w-xl flex-wrap justify-center gap-2 rounded-3xl border border-white/10 bg-white/[0.035] p-3 sm:flex-nowrap" @submit.prevent="explore">
        <div class="flex rounded-xl border border-white/10 bg-black p-1">
          <button v-for="item in ['imdb', 'tmdb'] as const" :key="item" type="button" class="rounded-lg px-4 py-2 text-[11px] font-semibold uppercase transition" :class="provider === item ? 'bg-white text-black' : 'text-white/50 hover:text-white'" @click="provider = item">{{ item }}</button>
        </div>
        <select v-if="provider === 'tmdb'" v-model="type" aria-label="Media type" class="rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white">
          <option value="movie">Movie</option>
          <option value="tv">TV show</option>
        </select>
        <input v-model="id" :placeholder="provider === 'imdb' ? 'IMDb ID · tt0137523' : 'TMDB ID · 550'" class="min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-4 py-3 font-mono text-xs outline-none placeholder:text-white/25 focus:border-white/35" autocomplete="off" spellcheck="false" required>
        <button type="submit" :disabled="pending || !id.trim()" class="rounded-xl bg-white px-5 py-3 text-xs font-bold text-black transition hover:bg-white/85 disabled:opacity-40">{{ pending ? 'Opening…' : 'Explore ↗' }}</button>
      </form>

      <div class="mt-8 flex flex-wrap justify-center gap-2 text-[10px] text-white/35">
        <span class="rounded-full border border-white/10 px-3 py-1.5">Movies</span>
        <span class="rounded-full border border-white/10 px-3 py-1.5">Shows</span>
        <span class="rounded-full border border-white/10 px-3 py-1.5">Anime</span>
        <span class="rounded-full border border-white/10 px-3 py-1.5">K-drama</span>
      </div>
    </section>
  </main>
</template>
