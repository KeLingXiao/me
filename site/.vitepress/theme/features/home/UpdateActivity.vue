<script setup lang="ts">
import {data} from '../../activity.data.mts';
import {ref, onMounted, onUnmounted} from 'vue';
const activityRoot = ref<HTMLElement>();
const ready = ref(false);
let observer: IntersectionObserver | undefined;
onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        ready.value = true;
        observer?.disconnect();
      }
    },
    {rootMargin: '300px'},
  );
  if (activityRoot.value) observer.observe(activityRoot.value);
});
onUnmounted(() => observer?.disconnect());
const level = (count: number) =>
  count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
</script>
<template>
  <section
    ref="activityRoot"
    class="update-activity"
    aria-labelledby="activity-title"
  >
    <header>
      <h2 id="activity-title">更新足迹</h2>
      <span>/</span>
      <p>更新频率</p>
    </header>
    <div v-if="data.available" class="calendar-scroll">
      <div
        v-if="ready"
        class="activity-grid"
        role="list"
        aria-label="过去52周每天的仓库更新次数，日本时间"
      >
        <div
          v-for="day in data.days"
          :key="day.date"
          role="listitem"
          class="activity-day"
          :class="{future: day.future}"
          :data-level="level(day.count)"
          :tabindex="day.future ? undefined : 0"
          :aria-label="`${day.date}：${day.future ? '尚未到来' : day.count + ' 次更新'}`"
          :title="`${day.date} · ${day.future ? '尚未到来' : day.count + ' 次更新'}`"
        />
      </div>
    </div>
    <p v-else class="activity-empty">暂时无法读取仓库更新记录</p>
    <footer>
      <span
        >过去 52 周<span v-if="data.available">
          · {{ data.total }} 次更新</span
        ></span
      >
      <div class="activity-legend" aria-label="颜色越深表示更新越多">
        <span>少</span><i v-for="n in 5" :key="n" :data-level="n - 1" /><span
          >多</span
        >
      </div>
    </footer>
    <p class="activity-note">按仓库提交次数统计 · 日本时间</p>
  </section>
</template>
<style scoped>
.update-activity {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  margin: 32px 0 0;
  padding: 20px 24px;
  border: 1px solid #30363d;
  border-radius: 6px;
  background: #0d1117;
}
header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}
header h2 {
  margin: 0;
  color: #e6edf3;
  font-size: 14px;
  font-weight: 500;
}
header > span,
header p {
  color: #8b949e;
  font-size: 12px;
}
.calendar-scroll {
  min-height: 110px;
  overflow-x: auto;
  padding: 2px;
  scrollbar-width: thin;
}
.activity-grid {
  display: grid;
  grid-template-rows: repeat(7, auto);
  grid-auto-flow: column;
  grid-template-columns: repeat(52, minmax(12px, 1fr));
  gap: 3px;
  width: 100%;
  min-width: 777px;
}
.activity-day {
  width: 100%;
  aspect-ratio: 1;
  box-sizing: border-box;
  border-radius: 2px;
  box-shadow: inset 0 0 0 1px #ffffff0d;
}
.activity-legend i {
  width: 10px;
  height: 10px;
  box-sizing: border-box;
  border-radius: 2px;
  box-shadow: inset 0 0 0 1px #ffffff0d;
}
[data-level='0'] {
  background: #161b22;
}
[data-level='1'] {
  background: #0e4429;
}
[data-level='2'] {
  background: #006d32;
}
[data-level='3'] {
  background: #26a641;
}
[data-level='4'] {
  background: #39d353;
}
.activity-day.future {
  opacity: 0.3;
}
.activity-day:hover,
.activity-day:focus-visible {
  outline: 1px solid #8b949e;
  outline-offset: 1px;
}
footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-top: 12px;
  color: #8b949e;
  font-size: 11px;
}
.activity-legend {
  display: flex;
  align-items: center;
  gap: 3px;
}
.activity-legend span:first-child {
  margin-right: 3px;
}
.activity-legend span:last-child {
  margin-left: 3px;
}
.activity-note {
  margin-top: 8px;
  color: #8b949e;
  font-size: 10px;
  line-height: 1.5;
}
.activity-empty {
  color: #8b949e;
  padding: 16px 0;
  font-size: 12px;
}
@media (max-width: 639px) {
  .update-activity {
    padding: 12px;
  }
}
</style>
