export type ViewType = 'list' | 'form' | 'none';

/**
 * Evaluates current SPA view based on location.hash.
 * Returns 'none' when not on the evaluation section at all.
 */
export const getCurrentView = (): ViewType => {
  const hash = location.hash || '';

  if (hash.startsWith('#/courses/evaluation/add/')) {
    return 'form';
  }

  if (hash === '#/courses/evaluation' || hash === '#/courses/evaluation/') {
    return 'list';
  }

  return 'none';
};

/**
 * Listens for route changes via hashchange and DOM mutations on main container.
 * Performs an immediate call on setup.
 */
export const onRouteChange = (callback: (view: ViewType, isContentUpdate?: boolean) => void): (() => void) => {
  let lastView: ViewType | null = null;
  let debounceTimer: number | null = null;

  const notify = (forceUpdate = false) => {
    const current = getCurrentView();
    if (current !== lastView || forceUpdate) {
      const isContentUpdate = current === lastView && forceUpdate;
      lastView = current;
      console.log(`[smart.ly] View: ${current} (hash: ${location.hash})`);
      callback(current, isContentUpdate);
    }
  };

  // 1. Immediate initial check
  notify(false);

  // 2. Hash change listener
  const handleHashChange = () => {
    notify(false);
  };
  window.addEventListener('hashchange', handleHashChange);

  // 3. Debounced MutationObserver fallback on div.layout-main or document.body
  const observeTarget = document.querySelector('div.layout-main') || document.body;

  const observer = new MutationObserver(() => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = window.setTimeout(() => {
      // Force update check when DOM mutates, so semester / year changes re-trigger list parsing
      notify(true);
    }, 400);
  });

  observer.observe(observeTarget, {
    childList: true,
    subtree: true,
  });

  // Return unsubscribe function
  return () => {
    window.removeEventListener('hashchange', handleHashChange);
    if (debounceTimer) clearTimeout(debounceTimer);
    observer.disconnect();
  };
};
