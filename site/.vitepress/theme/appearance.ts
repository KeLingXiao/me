import {nextTick, onBeforeUnmount, provide, type Ref} from 'vue';

export function useAppearanceTransition(isDark: Ref<boolean>) {
  let busy = false;
  let active: ViewTransition | undefined;
  let disposed = false;
  provide('toggle-appearance', async (event?: MouseEvent) => {
    if (busy || disposed) return;
    if (
      !document.startViewTransition ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      isDark.value = !isDark.value;
      return;
    }
    const button =
      event?.currentTarget instanceof Element
        ? event.currentTarget.getBoundingClientRect()
        : undefined;
    const x =
      event?.clientX ||
      (button ? button.left + button.width / 2 : innerWidth / 2);
    const y = event?.clientY || (button ? button.top + button.height / 2 : 32);
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    busy = true;
    document.documentElement.classList.add('appearance-transition');
    try {
      active = document.startViewTransition(async () => {
        if (disposed) return;
        isDark.value = !isDark.value;
        await nextTick();
      });
      await active.ready;
      if (!disposed) {
        await document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: 'cubic-bezier(.22,1,.36,1)',
            pseudoElement: '::view-transition-new(root)',
          },
        ).finished;
      }
      await active.finished;
    } catch {
      // A skipped transition still commits the theme update.
      active?.skipTransition();
    } finally {
      document.documentElement.classList.remove('appearance-transition');
      active = undefined;
      busy = false;
    }
  });
  onBeforeUnmount(() => {
    disposed = true;
    active?.skipTransition();
    document.documentElement.classList.remove('appearance-transition');
  });
}
