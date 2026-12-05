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
</style>
