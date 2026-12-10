<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import {formatDateTime} from '../date-time';

const props = defineProps<{value: string; dateOnly?: boolean}>();
const ready = ref(false);
onMounted(() => {
  ready.value = true;
});
// Keep SSR and hydration identical until the browser's preferences are available.
const label = computed(() =>
  ready.value
    ? formatDateTime(
        props.value,
        [...navigator.languages],
        undefined,
        props.dateOnly,
      )
    : props.value,
);
</script>

<template>
  <time :datetime="value"><slot />{{ label }}</time>
</template>
