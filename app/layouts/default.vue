<script setup lang="ts">

import AppHeader from '@/components/layouts/layout_components/AppHeader.vue'
import AppFooter from '@/components/layouts/layout_components/AppFooter.vue'
</script>
<template>
  <div class="min-h-screen flex flex-col">
    <AppHeader
    />

    <!--
      The page scrolls inside the container below, never in the window. On every page change,
      app/router.options.ts scrolls it back to the top and focuses the page.
    -->
    <main class="flex-1" tabindex="-1">
      <div data-scroll-container class="max-w-3xl mx-auto px-4 flex flex-col h-full max-h-[80vh] overflow-auto scrollbar-style">
        <slot/>

        <img :src="resolveImage('banner_abordajeux.png')" class="opacity-25 bottom-10 w-full max-w-3xl sticky -z-40">

      </div>

    </main>

    <AppFooter class="sticky bottom-0"/>
  </div>
</template>

<style>
.scrollbar-style{
  scrollbar-width: thin;
  scrollbar-color: rgba(135, 92, 51, 0.5) rgba(105, 85, 61, 0.5);
}

</style>
