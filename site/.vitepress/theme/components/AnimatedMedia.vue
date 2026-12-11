<script setup lang="ts">
import {ref, watch, onUnmounted} from 'vue';
import {observeVideoVisibility} from './video-visibility';
defineProps<{
  src: string;
  poster: string;
  fallback: string;
  alt: string;
  width: number;
  height: number;
}>();
const failed = ref(false);
const video = ref<HTMLVideoElement>();
let stop: (() => void) | undefined;
watch(
  video,
  (element) => {
    stop?.();
    stop = element ? observeVideoVisibility(element) : undefined;
  },
  {flush: 'post'},
);
onUnmounted(() => stop?.());
</script>
<template>
  <figure class="animated-media">
    <video
      ref="video"
      v-if="!failed"
      :src="src"
      :poster="poster"
      :width="width"
      :height="height"
      controls
      loop
      muted
      playsinline
      preload="none"
      :aria-label="alt || '动画演示，点击播放'"
      @error="failed = true"
    />
    <img
      v-else
      :src="poster"
      :width="width"
      :height="height"
      :alt="alt"
      loading="lazy"
      decoding="async"
    />
    <figcaption>
      <a :href="fallback" target="_blank" rel="noopener">查看原始 GIF</a>
    </figcaption>
  </figure>
</template>
<style scoped>
.animated-media {
  margin: 24px 0;
}
.animated-media video,
.animated-media img {
  display: block;
  max-width: 100%;
  height: auto;
}
.animated-media figcaption {
  font-size: 12px;
  text-align: right;
  color: var(--vp-c-text-3);
}
</style>
