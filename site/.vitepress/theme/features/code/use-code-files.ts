import {computed, ref} from 'vue';
import type {CodeSource} from '../../../shared/code-source';

// Editing state is independent from panel resizing, routing and resource fetching.
export function useCodeFiles() {
  const entry = ref<CodeSource>();
  const activeFile = ref(0);
  const text = ref('');
  const drafts = new Map<string, string>();
  const codeFiles = computed(() =>
    entry.value ? [entry.value, ...(entry.value.dependencies || [])] : [],
  );
  const currentFile = computed(() => codeFiles.value[activeFile.value]);
  const draft = computed({
    get: () => text.value,
    set(value: string) {
      text.value = value;
      const file = currentFile.value;
      if (file) {
        if (value === file.source) drafts.delete(file.path);
        else drafts.set(file.path, value);
      }
    },
  });
  function selectFile(index: number) {
    if (!codeFiles.value[index]) return;
    activeFile.value = index;
    text.value = drafts.get(currentFile.value.path) ?? currentFile.value.source;
  }
  function openFiles(source: CodeSource) {
    entry.value = source;
    activeFile.value = 0;
    text.value = drafts.get(source.path) ?? source.source;
  }
  function resetFile() {
    const file = currentFile.value;
    if (!file) return;
    drafts.delete(file.path);
    text.value = file.source;
  }
  return {
    entry,
    activeFile,
    draft,
    codeFiles,
    currentFile,
    selectFile,
    openFiles,
    resetFile,
  };
}
