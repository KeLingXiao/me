import {ref, onMounted} from 'vue';

const key = 'interview-reader-v1';
export function useReaderPreferences() {
  const size = ref(16);
  onMounted(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '{}');
      if (Number.isFinite(stored.size))
        size.value = Math.max(14, Math.min(22, stored.size));
    } catch {
      /* Reading works without browser storage. */
    }
  });
  function setSize(delta: number) {
    size.value = Math.max(14, Math.min(22, size.value + delta));
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '{}');
      localStorage.setItem(key, JSON.stringify({...stored, size: size.value}));
    } catch {
      /* Reading works without browser storage. */
    }
  }
  return {size, setSize};
}
