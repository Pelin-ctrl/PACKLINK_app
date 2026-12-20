let navBound = false;

export function initBurger() {
  const burger = document.querySelector('[data-burger]');
  const nav = document.getElementById('site-nav');
  if (!burger || !nav) return;
  const desktop = window.matchMedia('(min-width: 1024px)');
  const setOpen = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? burger.dataset.labelClose : burger.dataset.labelOpen);
    document.body.classList.toggle('nav-open', open);
  };
  burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a') && !desktop.matches) setOpen(false); });
  if (navBound) return;
  navBound = true;
  document.addEventListener('click', (e) => {
    if (document.body.classList.contains('nav-open') && !e.target.closest('.site-nav, [data-burger]')) {
      document.body.classList.remove('nav-open');
      const b = document.querySelector('[data-burger]');
      if (b) { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', b.dataset.labelOpen); }
    }
  });
}

export function initMedia() {
  const media = document.querySelector('[data-media]');
  if (!media) return;
  const posts = [...media.querySelectorAll('[data-post]')];
  const tabs = [...media.querySelectorAll('[data-media-tabs] [data-category]')];
  const searchForm = media.querySelector('[data-media-search]');
  const searchInput = searchForm.querySelector('input');
  const grid = media.querySelector('[data-fresh-grid]');
  const pageSize = Number(grid.dataset.pageSize) || 7;
  const moreBtn = media.querySelector('[data-fresh-more]');
  const soon = media.querySelector('[data-media-soon]');
  const empty = media.querySelector('[data-media-empty]');
  let category = '';
  let freshLimit = pageSize;

  const visibleItems = (t) => [...t.children].filter((el) => !el.hidden);
  const updateArrows = (track) => {
    const prev = media.querySelector(`[data-carousel-prev="${track.id}"]`);
    const next = media.querySelector(`[data-carousel-next="${track.id}"]`);
    if (!prev || !next) return;
    if (track.scrollWidth > track.clientWidth + 1) {
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    } else {
      const items = visibleItems(track);
      const page = Number(track.dataset.page || 0);
      const pages = Math.max(1, Math.ceil(items.length / 2));
      const paged = track.classList.contains('media-interviews');
      if (paged) items.forEach((el, i) => el.classList.toggle('is-offpage', Math.floor(i / 2) !== page));
      prev.disabled = !paged || page <= 0;
      next.disabled = !paged || page >= pages - 1;
    }
  };

  const apply = () => {
    const words = searchInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0; let matching = 0;
    posts.forEach((post) => {
      let show = (!category || post.dataset.category === category) && words.every((w) => post.dataset.search.includes(w));
      if (show && 'fresh' in post.dataset) {
        matching += 1;
        show = shown < freshLimit;
        if (show) shown += 1;
      }
      post.hidden = !show;
    });
    moreBtn.hidden = matching <= shown;
    soon.hidden = Boolean(category || words.length);
    let any = false;
    media.querySelectorAll('[data-media-section]').forEach((s) => {
      const visible = [...s.querySelectorAll('[data-post]')].some((p) => !p.hidden);
      s.hidden = !visible; any = any || visible;
    });
    empty.hidden = any;
    media.querySelectorAll('[data-carousel]').forEach(updateArrows);
  };
  const setCategory = (v) => {
    category = v; freshLimit = pageSize;
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.category === v)));
    apply();
  };
  tabs.forEach((t) => t.addEventListener('click', () => setCategory(t.dataset.category)));
  media.querySelectorAll('[data-media-tab-link]').forEach((l) => l.addEventListener('click', () => {
    setCategory(l.dataset.mediaTabLink);
    media.querySelector('[data-media-tabs]').scrollIntoView({ block: 'start' });
  }));
  searchForm.addEventListener('submit', (e) => { e.preventDefault(); apply(); });
  searchInput.addEventListener('input', () => { freshLimit = pageSize; apply(); });
  moreBtn.addEventListener('click', () => { freshLimit += pageSize; apply(); });

  media.querySelectorAll('[data-carousel]').forEach((track) => {
    const step = (dir) => {
      if (track.scrollWidth > track.clientWidth + 1) {
        const first = visibleItems(track)[0];
        track.scrollBy({ left: dir * (first ? first.getBoundingClientRect().width : track.clientWidth), behavior: 'smooth' });
      } else {
        track.dataset.page = String(Math.max(0, Number(track.dataset.page || 0) + dir));
        updateArrows(track);
      }
    };
    media.querySelector(`[data-carousel-prev="${track.id}"]`).addEventListener('click', () => step(-1));
    media.querySelector(`[data-carousel-next="${track.id}"]`).addEventListener('click', () => step(1));
    track.addEventListener('scroll', () => updateArrows(track), { passive: true });
  });

  media.querySelectorAll('[data-video-open]').forEach((button) => {
    const dialog = document.getElementById(button.dataset.videoOpen);
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const frame = dialog.querySelector('iframe[data-src]');
    const video = dialog.querySelector('video');
    button.addEventListener('click', () => { if (frame) frame.src = frame.dataset.src; dialog.showModal(); });
    dialog.querySelectorAll('[data-dialog-close]').forEach((c) => c.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { if (frame) frame.removeAttribute('src'); if (video) video.pause(); button.focus(); });
  });
  apply();
}

export function initToc() {
  const links = [...document.querySelectorAll('[data-toc-link]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.removeAttribute('aria-current'));
      const link = byId.get(entry.target.id);
      if (link) link.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-20% 0px -65% 0px' });
  document.querySelectorAll('[data-toc-section]').forEach((el) => { if (byId.has(el.id)) observer.observe(el); });
}
