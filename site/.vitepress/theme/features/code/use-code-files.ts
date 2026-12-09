import {computed, ref} from 'vue';
import type {CodeSource} from '../../../shared/code-source';

// Editing state is independent from panel resizing, routing and resource fetching.
export function useCodeFiles() {
  const entry = ref<CodeSource>();
  const activeFile = ref(0);
  const draft = ref('');
  const drafts = new Map<string, string>();
  const codeFiles = computed(() =>
    entry.value ? [entry.value, ...(entry.value.dependencies || [])] : [],
  );
  const currentFile = computed(() => codeFiles.value[activeFile.value]);
  function selectFile(index: number) {
    if (!codeFiles.value[index]) return;
    if (currentFile.value) drafts.set(currentFile.value.path, draft.value);
    activeFile.value = index;
    draft.value =
      drafts.get(currentFile.value.path) ?? currentFile.value.source;
  }
  function openFiles(source: CodeSource) {
    entry.value = source;
    activeFile.value = 0;
    drafts.clear();
    draft.value = source.source;
  }
  function resetFile() {
    draft.value = currentFile.value?.source || '';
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
