<script setup lang="ts">
const tmdb = useTMDB()
const { data: movies, status, error } = await useAsyncData('trending_movies_week', () => tmdb.trending.movies({ time_window: 'week' }))
const { data: shows } = await useAsyncData('trending_shows_week', () => tmdb.trending.tv({ time_window: 'week' }))

// const movies = ref({ results: [] })
// const shows = ref({ results: [] })

const pending = computed(() => status.value === 'pending')

const fullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    document.exitFullscreen()
  }
}

onMounted(() => {
  const layout = window.localStorage.getItem('app_layout')
  if (layout) {
    setPageLayout(layout)
  }
})
</script>
<template>

  <div class="relative w-full p-2 p-0 mb-8">

<div class="relative w-full h-[80vh] md:h-dvh md:pb-36 bg-background overflow-hidden" data-testid="hero-section">
  <picture class="absolute inset-0 w-full h-full transition-opacity duration-500 select-none pointer-events-none opacity-100">
    <source media="(min-width: 1920px)" srcset="https://imgcdn.thmanyah.com/cdn-cgi/image/width=2560,height=1440,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg">
    <source media="(min-width: 1024px)" srcset="https://imgcdn.thmanyah.com/cdn-cgi/image/width=1920,height=1080,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg">
    <source media="(min-width: 768px)" srcset="https://imgcdn.thmanyah.com/cdn-cgi/image/width=1024,height=768,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg"><img alt="" class="absolute inset-0 w-full h-full object-cover" fetchpriority="high" src="https://imgcdn.thmanyah.com/cdn-cgi/image/width=768,height=1024,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg">
  </picture>
  <picture class="absolute inset-0 w-full h-full transition-opacity duration-500 select-none pointer-events-none opacity-100">
    <source media="(min-width: 1920px)" srcset="https://imgcdn.thmanyah.com/cdn-cgi/image/width=2560,height=1440,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg">
    <source media="(min-width: 1024px)" srcset="https://imgcdn.thmanyah.com/cdn-cgi/image/width=1920,height=1080,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg">
    <source media="(min-width: 768px)" srcset="https://imgcdn.thmanyah.com/cdn-cgi/image/width=1024,height=768,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg"><img alt="" class="absolute inset-0 w-full h-full object-cover" fetchpriority="high" src="https://imgcdn.thmanyah.com/cdn-cgi/image/width=768,height=1024,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1ijmzqhnd1mj20zl0k07g2.jpg">
  </picture>
  <div class="absolute bottom-0 h-36 z-1 w-full hidden md:block" style="filter: blur(28px); background: linear-gradient(transparent, rgb(0, 0, 0));"></div>
  <div class="absolute inset-0 bg-linear-to-b from-black/0 to-black"></div>
  <div class="absolute h-[500px] -bottom-[250px] w-full md:hidden" style="backdrop-filter: blur(2px); background: linear-gradient(179.62deg, rgba(0, 0, 0, 0) 13.6%, rgba(0, 0, 0, 0.8) 50%, rgb(0, 0, 0) 90%);"></div>
  <div class="absolute md:bottom-17.5 bottom-4 left-0 right-0 p-4 md:p-16 md:pb-42.5 z-20">
    <div class="transition-all opacity-100 translate-y-0 duration-500 max-w-2xl flex flex-col md:items-start items-center md:gap-5 gap-2.5"><img alt="لماذا تستحق الديربيات السعودية اهتمامًا أكبر؟" loading="lazy" width="300" height="150" decoding="async" data-nimg="1" class="h-33.5 w-auto object-contain max-w-54 object-bottom" src="https://imgcdn.thmanyah.com/cdn-cgi/image/width=321,height=161,quality=100,source=thmanyah/https%3A%2F%2Fimg.thmanyah.com%2Foriginal%2F3b9aca00la1igcdgmw38yj20dj06amx0.jpg" style="color: transparent;">
      <div class="flex flex-col items-center md:items-start gap-2 md:gap-3">
        <div class="flex items-center justify-center md:justify-start gap-2 text-foreground/75"><span>sport • Show</span></div>
        <h2 class="styled-font text-foreground text-xl md:text-2xl font-bold text-center md:text-start line-clamp-2 max-w-87.5">لماذا تستحق الديربيات السعودية اهتمامًا أكبر؟</h2>
        <p class="text-foreground/75 text-center md:text-start font-light text-[.8125rem] leading-relaxed max-w-87.5 line-clamp-3">في الحلقة الجديدة من «المؤتمر» مع نواف العقيل، نبدأ باستعراض أجواء ديربي حائل، ونناقش أسباب تميزه رغم غياب النجوم العالميين، ومدى ارتباط المنافسة بين الطائي والجبلين بهوية المدينة ومجتمعها.</p>
      </div>
      <div class="flex items-center gap-4 pt-4">
        <div class="flex flex-col gap-2"><button data-slot="button" data-variant="secondary" data-size="default" class="inline-flex items-center justify-center gap-1 whitespace-nowrap text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-20 [&amp;_svg]:pointer-events-none [&amp;_svg:not([class*='size-'])]:size-6 shrink-0 [&amp;_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 aria-invalid:border-destructive bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80 h-[2.6875rem] px-4 rounded-full py-2 has-[&gt;svg]:px-3 min-w-40"><svg width="24" height="25" viewBox="0 0 24 25" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3.34375 4.83788C3.344 3.30853 4.99642 2.34989 6.32422 3.10741L6.32324 3.10838L19.0098 10.3389L19.3408 10.5283V10.5722C20.4206 11.4885 20.3091 13.2653 19.0107 14.0068H19.0098L6.32324 21.2383C4.99538 21.9956 3.34375 21.0372 3.34375 19.5078V4.83788Z" fill="currentColor"></path>
            </svg>Watch Now</button></div><button type="button" aria-label="لماذا تستحق الديربيات السعودية اهتمامًا أكبر؟" class="flex items-center justify-center size-12 rounded-full bg-foreground/20 backdrop-blur-md text-foreground hover:bg-foreground/30 transition-colors"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="size-6 -scale-x-100">
            <path d="M14.9844 3.45475C15.286 3.17092 15.7601 3.18537 16.0439 3.48698C16.3275 3.78862 16.3132 4.26276 16.0117 4.54655L8.09082 12.0006L16.0117 19.4548C16.3131 19.7386 16.3277 20.2128 16.0439 20.5143C15.7601 20.8156 15.2859 20.8301 14.9844 20.5465L6.48438 12.5465L6.45215 12.5143C6.44684 12.5087 6.44162 12.5025 6.43652 12.4967C6.43209 12.4917 6.4281 12.4862 6.42383 12.4811C6.41229 12.4674 6.40101 12.4535 6.39063 12.4391C6.3872 12.4344 6.38416 12.4293 6.38086 12.4245C6.36262 12.398 6.34842 12.3695 6.33398 12.3415C6.32415 12.3223 6.31376 12.3036 6.30566 12.2839C6.29573 12.2596 6.28852 12.2346 6.28125 12.2096C6.27483 12.1876 6.26804 12.1657 6.26367 12.1432C6.25885 12.1183 6.25618 12.0932 6.25391 12.068C6.25184 12.0453 6.24999 12.0225 6.25 11.9997C6.25002 11.9768 6.2518 11.9541 6.25391 11.9313C6.25622 11.9062 6.25882 11.881 6.26367 11.8561C6.26818 11.8331 6.27456 11.8104 6.28125 11.7878C6.28815 11.7644 6.29546 11.7411 6.30469 11.7184C6.31348 11.6968 6.32407 11.6758 6.33496 11.6549C6.34319 11.6392 6.34995 11.6224 6.35938 11.6071L6.38477 11.569C6.38807 11.5643 6.39207 11.56 6.39551 11.5553C6.40143 11.5473 6.40681 11.5387 6.41309 11.5309C6.42255 11.5192 6.43308 11.508 6.44336 11.4967C6.44627 11.4935 6.44917 11.4902 6.45215 11.487C6.45729 11.4815 6.4625 11.4757 6.46777 11.4704L14.9844 3.45475Z" fill="currentColor"></path>
          </svg></button>
      </div>
    </div>
    <div class="absolute left-1/2 -translate-x-1/2 flex z-10 mt-4 md:mt-0"><button aria-label="انتقل إلى العرض" class="relative flex items-center justify-center h-6 min-w-6 px-1.5 pointer-events-none md:pointer-events-auto md:cursor-pointer hover:[&amp;&gt;div]:bg-foreground/80">
        <div class="relative h-2 overflow-hidden rounded-full transition-all duration-300 w-2 bg-foreground/50"></div>
      </button><button aria-label="انتقل إلى حلقة ما الذي يجعل ديربي جدة مختلفًا عن بقية الديربيات؟" class="relative flex items-center justify-center h-6 min-w-6 px-1.5 pointer-events-none md:pointer-events-auto md:cursor-pointer hover:[&amp;&gt;div]:bg-foreground/80">
        <div class="relative h-2 overflow-hidden rounded-full transition-all duration-300 w-2 bg-foreground/50"></div>
      </button><button aria-label="انتقل إلى حلقة مقابلات الجماهير: الجبلين ضد الطائي 2-1" class="relative flex items-center justify-center h-6 min-w-6 px-1.5 pointer-events-none md:pointer-events-auto md:cursor-pointer hover:[&amp;&gt;div]:bg-foreground/80">
        <div class="relative h-2 overflow-hidden rounded-full transition-all duration-300 w-2 bg-foreground/50"></div>
      </button><button aria-label="انتقل إلى حلقة لماذا تستحق الديربيات السعودية اهتمامًا أكبر؟" class="relative flex items-center justify-center h-6 min-w-6 px-1.5 pointer-events-none md:pointer-events-auto md:cursor-pointer" aria-current="true">
        <div class="relative h-2 overflow-hidden rounded-full transition-all duration-300 w-8 bg-foreground/40"><span class="hero-indicator-fill absolute inset-y-0 start-0 rounded-full bg-foreground" style="animation-duration: 9000ms; animation-play-state: running;"></span></div>
      </button><button aria-label="انتقل إلى حلقة كيف حل محزري أزمة الهلال؟ وبداية فانتزي روشن" class="relative flex items-center justify-center h-6 min-w-6 px-1.5 pointer-events-none md:pointer-events-auto md:cursor-pointer hover:[&amp;&gt;div]:bg-foreground/80">
        <div class="relative h-2 overflow-hidden rounded-full transition-all duration-300 w-2 bg-foreground/50"></div>
      </button></div>
  </div>
</div>

  </div>

  <div class="relative w-full p-2 p-0 mb-8 hidden ">
    <img
      class="w-full aspect-square object-cover object-center rounded-[12vw] hidden"
      src="https://image.tmdb.org/t/p/original/sYsaVy047cfGTLMfcRihee3ShnM.jpg"
    />
    <div
      class="w-full aspect-square mask-b-from-45% mashk-radial-[50%_90%] mask-radial-from-70% bg-[url(https://image.tmdb.org/t/p/original/sYsaVy047cfGTLMfcRihee3ShnM.jpg)] bg-cover bg-center bg-fixed hidden"
    ></div>
    <div
      class="w-full aspect-square bg-[url(https://image.tmdb.org/t/p/original/sYsaVy047cfGTLMfcRihee3ShnM.jpg)] bg-cover bg-contain bg-center bg-fixed rounded-[12vw]"
    ></div>
    <div class="absolute bottom-0">
      <h1 class="font-heading text-white text-3xl font-black ml-4 mb-14">Spider-Man</h1>
    </div>
  </div>
  <div class="font-heading px-3 hidden">
    <h1 class="text-5xl font-black my-8" @click="fullscreen">{{ $t('pages.home') }}</h1>
  </div>

  <!--
  <div class="px-3" v-if="!pending">
    <div v-if="error"></div>
    <UiMediaScroll v-else :items="movies.results" title="This Week's Trending Movies">
      <template #item="{ id, poster_path, title, original_title, vote_average, release_date }">
        <MediaCard :id :lazy="true" type="movie" />
      </template>
    </UiMediaScroll>
  </div>
  -->

  <div class="px-3">
    <UiMediaScroll :items="shows.results" title="This Week's Trending TV Shows">
      <template #item="{ poster_path, name, original_name, vote_average, first_air_date }">
        <UiMediaCard :poster="poster_path" :title="name || original_name" :score="vote_average" :year="first_air_date" />
      </template>
    </UiMediaScroll>
  </div>
</template>
