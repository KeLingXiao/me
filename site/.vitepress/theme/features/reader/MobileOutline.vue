<script setup lang="ts">
import {ref} from 'vue';
defineProps<{headings: {id: string; title: string; sub: boolean}[]}>();
const dialog = ref<HTMLDialogElement>();
function jump(id: string) {
  dialog.value?.close();
  document
    .getElementById(id)
    ?.scrollIntoView({block: 'start', behavior: 'instant'});
}
</script>
<template>
  <button
    class="outline-toggle"
    aria-haspopup="dialog"
    aria-label="打开文章目录"
    @click="dialog?.showModal()"
  >
    目录
  </button>
  <dialog ref="dialog" aria-label="文章目录" @click.self="dialog?.close()">
    <section>
      <header>
        文章目录<button autofocus @click="dialog?.close()">关闭</button>
      </header>
      <nav>
        <button
          v-for="h in headings"
          :key="h.id"
          :class="{sub: h.sub}"
          @click="jump(h.id)"
        >
          {{ h.title }}
        </button>
      </nav>
    </section>
  </dialog>
</template>
<style scoped>
.outline-toggle {
  display: none;
}
@media (max-width: 767px) {
  .outline-toggle {
    display: block;
    position: fixed;
    right: 12px;
    bottom: calc(78px + env(safe-area-inset-bottom));
    z-index: 30;
    font-size: 13px;
    width: 46px;
    height: 44px;
    border: 1px solid var(--vp-c-border);
    border-radius: 6px;
    background: var(--vp-c-bg-elv);
    color: var(--vp-c-brand-1);
  }
}
dialog {
  padding: 0;
  border: 0;
  border-radius: 16px 16px 0 0;
  margin: auto auto 0;
  width: 100%;
  max-width: 540px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
}
dialog::backdrop {
  background: #0008;
}
section {
  padding: 0 20px calc(12px + env(safe-area-inset-bottom));
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}
header button {
  color: var(--vp-c-brand-1);
  min-height: 48px;
}
nav {
  overflow: auto;
  max-height: 58dvh;
  overscroll-behavior: contain;
}
nav button {
  display: block;
  text-align: left;
  min-height: 44px;
  width: 100%;
  font-size: 15px;
  border-top: 1px solid var(--vp-c-divider);
}
.sub {
  padding-left: 18px;
  color: var(--vp-c-text-2);
  font-size: 14px;
}
</style>
