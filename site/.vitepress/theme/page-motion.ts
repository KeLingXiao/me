export function createPageMotion() {
  let active: Animation | undefined;
  function stop() {
    active?.cancel();
    active = undefined;
  }
  return {
    stop,
    enter(element: HTMLElement | null, reducedMotion: boolean) {
      stop();
      if (!element || reducedMotion || typeof element.animate !== 'function')
        return;
      active = element.animate(
        [
          {opacity: 0, transform: 'translateY(8px)'},
          {opacity: 1, transform: 'translateY(0)'},
        ],
        {duration: 220, easing: 'cubic-bezier(.16,1,.3,1)'},
      );
    },
  };
}
