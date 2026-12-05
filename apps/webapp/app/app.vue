<script setup lang="ts">
const route = useRoute()

watch(
  () => route.fullPath,
  (path) => {
    console.log('Navigated to:', path)
  },
)
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<style>
.page-enter-active,
.page-leave-active {
  transition: all 0.4s;
  background: red;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
  filter: blur(1rem);
}
</style>
