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
  let scrollFrame = 0;
  let measureFrame = 0;
  function scheduleMeasure() {
    if (!measureFrame)
      measureFrame = requestAnimationFrame(() => {
        measureFrame = 0;
        measureReading();
      });
  }
  let headingPositions: {top: number; title: string}[] = [];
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
      top: h.getBoundingClientRect().top + window.scrollY,
      title: h.textContent?.replace(/\s*#$/, '').trim() || '',
    }));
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
    learning.update(activePath, progress.value, lastPosition, lastHeading);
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
    lastHeading = headingPositions[low - 1]?.title || '';
    clearTimeout(positionTimer);
    positionTimer = setTimeout(savePosition, 250);
  }
  function continueReading() {
    const position = resume.value;
    resume.value = 0;
    window.scrollTo({top: position, behavior: 'instant'});
  }
  function startReading() {
    resume.value = 0;
    window.scrollTo({top: 0, behavior: 'instant'});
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
    window.removeEventListener('pagehide', savePosition);
    window.removeEventListener('scroll', scheduleScroll);
    window.removeEventListener('resize', scheduleMeasure);
  });
  return {progress, resume, continueReading, startReading, measureReading};
}
