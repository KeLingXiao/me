<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { renderMermaid } from './mermaid'

const props = defineProps<{ source: string }>()
const { isDark } = useData()
const svg = ref('')
const error = ref('')
let mounted = false
let request = 0

async function draw() {
  if (!mounted) return
  const current = ++request
  error.value = ''
  try {
    const result = await renderMermaid(props.source, isDark.value)
    if (mounted && current === request) svg.value = result.svg
  } catch {
    if (mounted && current === request) {
      svg.value = ''
      error.value = '图表无法渲染，请检查 Mermaid 语法。'
    }
  }
}

watch([() => props.source, isDark], draw)
onMounted(() => { mounted = true; draw() })
onBeforeUnmount(() => { mounted = false; request++ })
</script>

<template>
  <figure class="mermaid-diagram vp-raw">
    <div v-if="svg" class="mermaid-diagram-canvas" role="img" aria-label="Mermaid 图表" v-html="svg" />
    <p v-else-if="error" role="alert">{{ error }}</p>
    <p v-else role="status">正在绘制图表…</p>
    <details :open="!!error">
      <summary>查看图表源码</summary>
      <pre><code>{{ source }}</code></pre>
    </details>
  </figure>
</template>

<style>
.vp-doc .mermaid-diagram{margin:24px 0;padding:16px;border:1px solid var(--vp-c-divider);border-radius:8px;background:var(--vp-c-bg);min-width:0}
.mermaid-diagram-canvas{overflow-x:auto;text-align:center}
.mermaid-diagram-canvas svg{display:block;margin:auto;height:auto;max-width:100%}
.mermaid-diagram>p{color:var(--vp-c-text-2);font-size:13px}
.mermaid-diagram details{margin-top:12px;border-top:1px solid var(--vp-c-divider);padding-top:10px}
.mermaid-diagram summary{cursor:pointer;color:var(--vp-c-text-2);font-size:12px}
.vp-doc .mermaid-diagram pre{padding:12px;overflow-x:auto;background:var(--vp-c-bg-soft);border-radius:4px}
.vp-doc .mermaid-diagram pre code{font:12px/1.7 var(--vp-font-family-mono);white-space:pre}
</style>
