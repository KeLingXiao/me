<script setup lang="ts">
import {nextTick, onMounted, onBeforeUnmount, ref, watch} from 'vue';
import {useRoute} from 'vitepress';
const route = useRoute();
const dialog = ref<HTMLDialogElement>();
const content = ref<HTMLElement>();
let listeners: (() => void)[] = [];
let trigger: HTMLElement | undefined;
let observer: IntersectionObserver | undefined;
let generation = 0;
function releaseContent() {
  // A queued close event from the previous opening must not clear a new one.
  if (dialog.value?.open) return;
  content.value?.replaceChildren();
  const previous = trigger;
  trigger = undefined;
  if (previous?.isConnected) previous.focus({preventScroll: true});
}
function close() {
  dialog.value?.close();
  // Release synchronously on navigation/unmount, before refs disappear.
  releaseContent();
}
async function enhance() {
  const current = ++generation;
  observer?.disconnect();
  listeners.forEach((remove) => remove());
  listeners = [];
  document.querySelectorAll('.code-block-tools').forEach((el) => el.remove());
  await nextTick();
  if (current !== generation) return;
  const initialize = (block: HTMLElement) => {
    if (!block.querySelector('pre') || block.querySelector('.code-block-tools'))
      return;
    const tools = document.createElement('div');
    tools.className = 'code-block-tools';
    const code = block.querySelector('code');
    const lines = code?.textContent?.split('\n').length || 0;
    if (lines > 22) {
      const fold = document.createElement('button');
      fold.type = 'button';
      fold.textContent = '展开代码 · ' + lines + ' 行';
      fold.setAttribute('aria-expanded', 'false');
      block.classList.add('code-folded');
      const toggle = () => {
        const folded = block.classList.toggle('code-folded');
        fold.textContent = folded ? '展开代码 · ' + lines + ' 行' : '收起代码';
        fold.setAttribute('aria-expanded', String(!folded));
      };
      fold.addEventListener('click', toggle);
      listeners.push(() => fold.removeEventListener('click', toggle));
      tools.append(fold);
    }
    const full = document.createElement('button');
    full.type = 'button';
    full.textContent = '全屏查看';
    full.setAttribute('aria-haspopup', 'dialog');
    const open = () => {
      if (!content.value || !dialog.value) return;
      trigger = full;
      const pre = block.querySelector('pre')!.cloneNode(true);
      content.value.replaceChildren(pre);
      dialog.value.showModal();
    };
    full.addEventListener('click', open);
    listeners.push(() => full.removeEventListener('click', open));
    tools.append(full);
    block.append(tools);
  };
  if (typeof IntersectionObserver !== 'undefined')
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            observer?.unobserve(entry.target);
            initialize(entry.target as HTMLElement);
          }
      },
      {rootMargin: '400px'},
    );
  document
    .querySelectorAll<HTMLElement>('.VPDoc .vp-doc div[class*="language-"]')
    .forEach((block) => {
      if (observer) observer.observe(block);
      else initialize(block);
    });
}
onMounted(enhance);
watch(
  () => route.path,
  () => {
    close();
    enhance();
  },
  {flush: 'post'},
);
onBeforeUnmount(() => {
  ++generation;
  observer?.disconnect();
  listeners.forEach((remove) => remove());
  close();
});
</script>
<template>
  <dialog
    ref="dialog"
    class="code-fullscreen"
    aria-label="代码全屏查看"
    @close="releaseContent"
    @click="
      (event) => {
        if (event.target === dialog) close();
      }
    "
  >
    <header>
      <strong>代码全屏查看</strong
      ><button autofocus @click="close">关闭 · Esc</button>
    </header>
    <div ref="content" class="vp-doc code-fullscreen-content" />
  </dialog>
</template>
