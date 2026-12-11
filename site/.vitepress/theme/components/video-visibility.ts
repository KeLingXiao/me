// Pause only: returning to the page never starts playback without user input.
export function observeVideoVisibility(video: HTMLVideoElement) {
  let inView = true;
  const pause = () => {
    if ((!inView || document.hidden) && !video.paused) video.pause();
  };
  const observer =
    typeof IntersectionObserver === 'undefined'
      ? undefined
      : new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          pause();
        });
  observer?.observe(video);
  document.addEventListener('visibilitychange', pause);
  video.addEventListener('play', pause);
  pause();
  return () => {
    observer?.disconnect();
    document.removeEventListener('visibilitychange', pause);
    video.removeEventListener('play', pause);
    if (!video.paused) video.pause();
  };
}
