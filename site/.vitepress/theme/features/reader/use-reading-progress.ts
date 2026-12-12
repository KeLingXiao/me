import {ref, nextTick, onMounted, onUnmounted, watch, type Ref} from 'vue';
import {useRoute, useData} from 'vitepress';
import {loadLearning, useLearning} from './learning';
export function useReadingProgress(
  article: Readonly<Ref<{title: string} | undefined>>,
) {
  const route = useRoute();
  const {page} = useData();
  const learning = useLearning();
  const progress = ref(0);
  const resume = ref(0);
  let activePath = '';
  let positionTimer: ReturnType<typeof setTimeout> | undefined;
  let ready = false;
  let lastPosition = 0;
  let lastHeading = '';
  let lastAnchor: string | undefined, lastDelta: number | undefined;
  const outline = ref<{id: string; title: string; sub: boolean}[]>([]);
  let restoring: {id: string; delta: number} | undefined;
  function stopRestoring() {
    restoring = undefined;
  }
  let scrollFrame = 0;
  let measureFrame = 0;
  function scheduleMeasure() {
    if (!measureFrame)
      measureFrame = requestAnimationFrame(() => {
        measureFrame = 0;
        measureReading();
      });
  }
  let headingPositions: {
    top: number;
    title: string;
    id: string;
    sub: boolean;
  }[] = [];
  let contentBottom = 0;
  let contentObserver: ResizeObserver | undefined;
  function measureReading() {
    const content = document.querySelector<HTMLElement>(
      '.VPDoc .content-container',
    );
    contentBottom = content
      ? content.getBoundingClientRect().bottom + window.scrollY
      : 0;
    headingPositions = [
      ...document.querySelectorAll<HTMLElement>(
        '.VPDoc .vp-doc h2,.VPDoc .vp-doc h3',
      ),
    ].map((h) => ({
      id: h.id,
      sub: h.tagName === 'H3',
      top: h.getBoundingClientRect().top + window.scrollY,
      title: h.textContent?.replace(/\s*#$/, '').trim() || '',
    }));
    outline.value = headingPositions.filter((h) => h.id);
    if (restoring) {
      const target = headingPositions.find((h) => h.id === restoring?.id);
      if (target && Math.abs(window.scrollY - target.top - restoring.delta) > 1)
        window.scrollTo({
          top: Math.max(0, target.top + restoring.delta),
          behavior: 'instant',
        });
    }
    updateProgress();
  }
  function scheduleScroll() {
    if (!scrollFrame)
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        onScroll();
      });
  }

  function savePosition() {
    if (!activePath || resume.value) return;
    learning.update(
      activePath,
      progress.value,
      lastPosition,
      lastHeading,
      lastAnchor,
      lastDelta,
    );
  }
  function onScroll() {
    if (!activePath) return;
    updateProgress();
    lastPosition = window.scrollY;
    let low = 0,
      high = headingPositions.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (headingPositions[middle].top < window.scrollY + 160) low = middle + 1;
      else high = middle;
    }
    const at = headingPositions[low - 1];
    lastHeading = at?.title || '';
    lastAnchor = at?.id || undefined;
    lastDelta = lastAnchor ? lastPosition - at.top : undefined;
    clearTimeout(positionTimer);
    positionTimer = setTimeout(savePosition, 250);
  }
  function continueReading() {
    const saved = learning.entry(activePath);
    const target = headingPositions.find((h) => h.id === saved?.anchor && h.id);
    if (target && saved?.delta !== undefined)
      restoring = {id: target.id, delta: saved.delta};
    const position =
      target && restoring
        ? Math.max(0, target.top + restoring.delta)
        : resume.value;
    resume.value = 0;
    window.scrollTo({top: position, behavior: 'instant'});
    onScroll();
    scheduleMeasure();
  }
  function startReading() {
    stopRestoring();
    resume.value = 0;
    window.scrollTo({top: 0, behavior: 'instant'});
    onScroll();
    savePosition();
  }

  function updateProgress() {
    if (!activePath) {
      contentObserver?.disconnect();
      headingPositions = [];
      progress.value = 0;
      return;
    }
    const total = contentBottom - window.innerHeight;
    progress.value =
      total <= 0
        ? 100
        : Math.min(
            100,
            Math.max(0, Math.round((window.scrollY / total) * 100)),
          );
  }
  async function trackPage() {
    await nextTick();
    if (!ready || page.value.isNotFound) return;
    stopRestoring();
    lastAnchor = lastDelta = undefined;
    outline.value = [];
    activePath = article.value ? route.path : '';
    resume.value = 0;
    lastPosition = 0;
    lastHeading = '';
    if (!activePath) {
      contentObserver?.disconnect();
      headingPositions = [];
      progress.value = 0;
      return;
    }
    learning.visit(activePath, article.value!.title);
    try {
      const position =
        learning.entry(activePath)?.position ??
        Number(localStorage.getItem('reader-position:' + activePath));
      if (Number.isFinite(position) && position > 200 && !window.location.hash)
        resume.value = position;
    } catch {}
    contentObserver?.disconnect();
    measureReading();
    const content = document.querySelector('.VPDoc .content-container');
    if (content) {
      contentObserver = new ResizeObserver(scheduleMeasure);
      contentObserver.observe(content);
    }
  }

  onMounted(() => {
    loadLearning();
    ready = true;
    trackPage();
    for (const type of [
      'wheel',
      'touchstart',
      'pointerdown',
      'keydown',
      'hashchange',
    ])
      window.addEventListener(type, stopRestoring, {passive: true});
    window.addEventListener('pagehide', savePosition);
    window.addEventListener('scroll', scheduleScroll, {passive: true});
    window.addEventListener('resize', scheduleMeasure);
  });
  watch(
    () => route.path,
    () => {
      clearTimeout(positionTimer);
      savePosition();
      trackPage();
    },
    {flush: 'pre'},
  );
  onUnmounted(() => {
    ready = false;
    cancelAnimationFrame(scrollFrame);
    cancelAnimationFrame(measureFrame);
    contentObserver?.disconnect();
    clearTimeout(positionTimer);
    savePosition();
    for (const type of [
      'wheel',
      'touchstart',
      'pointerdown',
      'keydown',
      'hashchange',
    ])
      window.removeEventListener(type, stopRestoring);
    window.removeEventListener('pagehide', savePosition);
    window.removeEventListener('scroll', scheduleScroll);
    window.removeEventListener('resize', scheduleMeasure);
  });
  return {
    outline,
    progress,
    resume,
    continueReading,
    startReading,
    measureReading,
  };
}
