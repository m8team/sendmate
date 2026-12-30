/**
 * Plays an element's animation once, when it first scrolls into view. Mark the element with data-play and
 * write its animations under [data-playing]. Only something still below the window gets that attribute, so
 * nothing already on screen is ever taken away, and without this script everything just shows as it ends up.
 * The attribute comes off when the animations finish.
 */
if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, intersectionRatio, boundingClientRect, target } of entries) {
        if (!isIntersecting) continue;
        // Half in view, or, for something too tall to ever be half in view, well up the window.
        if (intersectionRatio < 0.5 && boundingClientRect.top > window.innerHeight * 0.4) continue;
        observer.unobserve(target);
        // Read before they start: "wait" holds them paused at their first frame (base.css).
        const animations = target.getAnimations({ subtree: true });
        target.setAttribute('data-playing', 'run');
        void Promise.allSettled(animations.map((a) => a.finished)).then(() => target.removeAttribute('data-playing'));
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] },
  );
  for (const el of document.querySelectorAll('[data-play]')) {
    if (el.getBoundingClientRect().top < window.innerHeight) continue;
    el.setAttribute('data-playing', 'wait');
    observer.observe(el);
  }
}
