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
let disposeWindow: (() => void) | undefined;
function showCode(source: HTMLElement, host: HTMLElement) {
  const code = source.querySelector?.('code');
  if (
    !code ||
    code.children.length < 200 ||
    !code.firstElementChild?.classList.contains('line')
  ) {
    host.replaceChildren(source.cloneNode(true));
    return;
  }
  const rows = Array.from(code.children);
  if (!rows.every((row) => row.classList.contains('line'))) {
    host.replaceChildren(source.cloneNode(true));
    return;
  }
  const pre = source.cloneNode(false) as HTMLElement;
  const body = code.cloneNode(false) as HTMLElement;
  const height = 25;
  pre.style.cssText +=
    ';overflow:visible;white-space:pre;line-height:25px;min-width:max-content;padding:0';
  body.style.cssText +=
    ';display:block;line-height:25px;white-space:pre;padding:0';
  pre.append(body);
  host.replaceChildren(pre);
  host.scrollTop = host.scrollLeft = 0;
  let last = -1,
    lastEnd = -1;
  function render() {
    const start = Math.max(0, Math.floor(host.scrollTop / height) - 12);
    const end = Math.min(
      rows.length,
      start + Math.ceil(host.clientHeight / height) + 24,
    );
    if (start === last && end === lastEnd) return;
    last = start;
    lastEnd = end;
    const fragment = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      if (i !== start) fragment.append('\n');
      fragment.append(rows[i].cloneNode(true));
    }
    body.style.paddingTop = start * height + 'px';
    body.style.paddingBottom = (rows.length - end) * height + 'px';
    body.replaceChildren(fragment);
  }
  const resize = new ResizeObserver(render);
  resize.observe(host);
  host.addEventListener('scroll', render, {passive: true});
  render();
  disposeWindow = () => {
    resize.disconnect();
    host.removeEventListener('scroll', render);
  };
}
function releaseContent() {
  // A queued close event from the previous opening must not clear a new one.
  if (dialog.value?.open) return;
  disposeWindow?.();
  disposeWindow = undefined;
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
      dialog.value.showModal();
      showCode(block.querySelector('pre')!, content.value);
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
