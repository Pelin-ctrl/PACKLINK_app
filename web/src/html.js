export const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PATHS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  play: '<path d="M8 5.5v13l11-6.5Z" fill="currentColor" stroke="none"/>'
};
export const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[n]}</svg>`;

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export function ruDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}
export function plural(n, forms) {
  const a = Math.abs(n) % 100; const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

const blank = (v) => v == null || String(v).trim() === '';
const searchText = (...p) => p.flat().filter((x) => !blank(x)).join(' ').toLowerCase();
const img = (src, cls, w, h) => (blank(src)
  ? `<span class="${cls} media-ph" aria-hidden="true"></span>`
  : `<img class="${cls}" src="${esc(src)}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`);
const likes = (p) => (p.href && !__STATIC__ ? `<p class="media-likes" aria-label="Нравится: ${Number(p.likes) || 0}"><svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>${Number(p.likes) || 0}</p>` : '');
const title = (tag, cls, text, href) => `<${tag} class="${cls}">${blank(href) ? esc(text) : `<a href="${esc(href)}" data-link>${esc(text)}</a>`}</${tag}>`;

export const siteHref = (site, href) => (href === '/media/' ? '/' : href);

export function header(site, user) {
  const hd = site.header;
  const nav = site.nav.map((n, i) => `
        <li class="site-nav__item">
          <a class="site-nav__link" href="${esc(siteHref(site, n.href))}"${n.href === '/media/' ? ' data-link' : ''} aria-describedby="nav-hint-${i}">${esc(n.label)}</a>
          <span class="site-nav__hint" id="nav-hint-${i}" role="tooltip">${esc(n.hint)}</span>
        </li>`).join('') + `
${__STATIC__ ? '' : `
        <li class="site-nav__item"><a class="site-nav__link" href="/favorites" data-link>Избранное</a></li>`}`;
  const authBtn = (cls) => (__STATIC__ ? '' : user
    ? `<button class="btn btn--accent ${cls}" type="button" data-logout title="${esc(user.name)}">Выйти</button>`
    : `<button class="btn btn--accent ${cls}" type="button" data-auth-open>Войти</button>`);
  return `<header class="site-header">
  <div class="container site-header__inner">
    <a class="logo" href="/" data-link aria-label="${esc(site.site.home_label)}"><img class="logo__img" src="/icons/logo.svg" alt="" width="247" height="64"></a>
    <nav id="site-nav" class="site-nav" aria-label="${esc(hd.nav_label)}">
      <ul class="site-nav__list">${nav}
      </ul>
      ${authBtn('site-nav__cta')}
    </nav>
    <div class="site-header__actions">
      ${authBtn('site-header__cta')}
      <button class="burger" type="button" data-burger aria-controls="site-nav" aria-expanded="false" aria-label="${esc(hd.burger_open)}" data-label-open="${esc(hd.burger_open)}" data-label-close="${esc(hd.burger_close)}">
        <span class="burger__line" aria-hidden="true"></span><span class="burger__line" aria-hidden="true"></span><span class="burger__line" aria-hidden="true"></span>
      </button>
    </div>
  </div>
</header>`;
}

export function footer(site) {
  const f = site.footer;
  const links = site.nav.map((n) => `<li><a href="${esc(siteHref(site, n.href))}"${n.href === '/media/' ? ' data-link' : ''}>${esc(n.label)}</a></li>`).join('');
  return `<footer class="site-footer">
  <div class="container">
    <div class="site-footer__top">
      <div class="site-footer__brand"><p class="site-footer__slogan">${esc(f.slogan)}</p></div>
      <div class="site-footer__contacts">
        <h2 class="site-footer__heading">${esc(f.contacts_title)}</h2>
        <div class="site-footer__contact-row">
          <a class="site-footer__icon-link" href="${esc(f.whatsapp_href)}" rel="noopener" target="_blank" aria-label="${esc(f.whatsapp_label)}"><img src="/icons/whatsapp.svg" alt="" width="54" height="54"></a>
          <a class="site-footer__phone" href="tel:${esc(f.phone_tel)}"><img src="/icons/phone.svg" alt="" width="54" height="54"><span><span class="visually-hidden">${esc(f.phone_label)}: </span>${esc(f.phone_display)}</span></a>
        </div>
      </div>
      <nav class="site-footer__nav" aria-label="${esc(f.menu_label)}"><ul class="site-footer__links">${links}</ul></nav>
    </div>
    <div class="site-footer__legal">
      <p class="site-footer__disclaimer">${esc(f.disclaimer)}</p>
    </div>
  </div>
</footer>`;
}

export function mediaPage(md) {
  const l = md.labels;
  const f = md.focus;
  const arrows = (id) => `<div class="media-arrows">
        <button class="media-arrow" type="button" data-carousel-prev="${id}" aria-label="${esc(l.prev)}">${icon('arrow-left')}</button>
        <button class="media-arrow" type="button" data-carousel-next="${id}" aria-label="${esc(l.next)}">${icon('arrow')}</button>
      </div>`;
  const actual = md.actual.map((p) => `
      <li class="media-actual media-actual--${esc(p.size)}" data-post data-category="${esc(p.category)}" data-search="${esc(searchText(p.title, p.text, p.source))}">
        <div class="media-actual__media">
          ${img(p.image, 'media-actual__img', 1079, 529)}
          ${blank(p.source) ? '' : `<div class="media-actual__pills"><span class="media-pill">${esc(p.source)}</span></div>`}
          ${p.read ? `<p class="media-actual__meta">${esc(ruDate(p.date))}  ·  ${p.read} ${esc(l.read)}</p>` : ''}
        </div>
        ${title('h3', 'media-card__title', p.title, p.href)}
        <p class="media-card__text">${esc(p.text)}</p>
        ${likes(p)}
      </li>`).join('');
  const fresh = md.fresh.map((p, i) => `
      <li class="media-card" data-post data-fresh data-category="${esc(p.category)}" data-search="${esc(searchText(p.title, p.text))}"${i >= md.fresh_page_size ? ' hidden' : ''}>
        ${img(p.image, 'media-card__img', 428, 383)}
        ${title('h3', 'media-card__title', p.title, p.href)}
        <p class="media-card__text">${esc(p.text)}</p>
        ${likes(p)}
      </li>`).join('');
  const interviews = md.interviews.map((iv, i) => {
    const dlg = `interview-video-${i + 1}`;
    const v = iv.video;
    let player;
    if (blank(v)) player = `<p class="video-dialog__soon">${esc(l.video_soon)}</p>`;
    else if (/\.(mp4|webm)(\?|$)/.test(v)) player = `<video class="video-dialog__player" controls preload="none" src="${esc(v)}"></video>`;
    else player = `<iframe class="video-dialog__player" data-src="${esc(iv.embed)}" title="${esc(iv.title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    return `
      <li class="interview${iv.no_consent ? ' interview--no-consent' : ''}" data-post data-category="interviews" data-search="${esc(searchText(iv.title, iv.text, iv.company, iv.person))}">
        <div class="interview__video">
          ${img(iv.poster, 'interview__poster', 1079, 529)}
          <span class="media-pill interview__company">${esc(iv.company)}</span>
          ${iv.no_consent ? '<span class="interview__warn">Нет согласия спикера — только предпросмотр</span>' : ''}
          <p class="interview__meta">${esc(ruDate(iv.date))}  ·  ${esc(iv.duration)} ${esc(l.minutes)}</p>
          <button class="interview__play" type="button" data-video-open="${dlg}" aria-label="${esc(`${l.watch}: ${iv.person}, «${iv.title}»`)}">${icon('play')}</button>
        </div>
        <div class="interview__info">
          <h3 class="interview__title">${esc(iv.title)}</h3>
          <p class="interview__text">${esc(iv.text)}</p>
          <div class="interview__person">
            ${blank(iv.avatar) ? '<span class="interview__avatar" aria-hidden="true"></span>' : `<img class="interview__avatar" src="${esc(iv.avatar)}" alt="" width="74" height="74" loading="lazy">`}
            <span class="interview__divider" aria-hidden="true"></span>
            <p class="interview__who"><span class="interview__name">${esc(iv.person)}</span><span class="interview__role">${esc(iv.role)}<br>«${esc(iv.org || iv.company)}»</span></p>
          </div>
          ${iv.pending ? `<p class="interview__note">${esc(l.pending_note)}${blank(iv.source_url) ? '' : ` ${esc(l.source)}: <a href="${esc(iv.source_url)}" target="_blank" rel="noopener noreferrer">${esc(iv.source_label || iv.source_url)}</a>`}</p>` : ''}
        </div>
        <dialog class="dialog video-dialog" id="${dlg}" aria-label="${esc(`${iv.person}: ${iv.title}`)}">
          <div class="video-dialog__head">
            <p class="video-dialog__title">${esc(iv.title)} — ${esc(iv.person)}</p>
            <button class="dialog__close" type="button" data-dialog-close aria-label="${esc(l.close)}">${icon('close')}</button>
          </div>
          ${player}
        </dialog>
      </li>`;
  }).join('');

  return `<div class="media" data-media>
  <section class="container media-intro" aria-labelledby="media-title">
    <div class="media-intro__text">
      <h1 id="media-title" class="media-intro__title">${esc(md.title)}</h1>
      <p class="media-intro__lead">${esc(md.lead)}</p>
      <div class="media-intro__links">${md.quick_links.map((q) => `
        <button class="media-intro__link" type="button" data-media-tab-link="${esc(q.tab)}">${esc(q.label)}</button>`).join('')}
      </div>
    </div>
    <img class="media-intro__image" src="${esc(md.image)}" alt="" width="1300" height="650" fetchpriority="high" decoding="async">
  </section>
  <div class="container media-controls">
    <form class="search media-search" role="search" data-media-search action="#" novalidate>
      <label class="visually-hidden" for="media-q">${esc(md.search.label)}</label>
      <input class="search__input" id="media-q" name="q" type="search" placeholder="${esc(md.search.placeholder)}" autocomplete="off">
      <button class="search__button" type="submit" aria-label="${esc(md.search.button)}">${icon('search')}</button>
    </form>
    <div class="mtabs media-tabs" role="group" aria-label="${esc(md.tabs_label)}" data-media-tabs>${md.tabs.map((t) => `
      <button class="mtabs__tab" type="button" data-category="${esc(t.id)}" aria-pressed="${t.id === ''}">${esc(t.label)}</button>`).join('')}
    </div>
  </div>
  <section class="media-section" aria-labelledby="media-focus" data-media-section>
    <h2 id="media-focus" class="container media-section__title">${esc(l.focus)}</h2>
    <div class="container container--wide">
      <article class="media-focus" data-post data-category="${esc(f.category)}" data-search="${esc(searchText(f.title))}">
        ${img(f.image, 'media-focus__img', 1879, 529)}
        <div class="media-focus__body">
          ${title('h3', 'media-focus__title', f.title, f.href)}
          <p class="media-focus__meta">${esc(ruDate(f.date))}  ·  ${f.read} ${esc(l.read)}</p>
          ${likes(f)}
        </div>
      </article>
    </div>
  </section>
  <section class="container media-section" aria-labelledby="media-actual" data-media-section>
    <div class="media-section__head"><h2 id="media-actual" class="media-section__title">${esc(l.actual)}</h2>${arrows('actual-track')}</div>
    <ul class="media-track" id="actual-track" data-carousel>${actual}
    </ul>
  </section>
  <section class="container media-section" aria-labelledby="media-fresh" data-media-section>
    <h2 id="media-fresh" class="media-section__title">${esc(l.fresh)}</h2>
    <ul class="media-grid" data-fresh-grid data-page-size="${md.fresh_page_size}">${fresh}
      <li class="media-soon" aria-hidden="true" data-media-soon><span>${esc(l.soon)}</span></li>
    </ul>
  </section>
  ${md.interviews.length ? `<section class="container media-section" aria-labelledby="media-interviews" data-media-section>
    <div class="media-section__head"><h2 id="media-interviews" class="media-section__title">${esc(l.interviews)}</h2>${arrows('interview-track')}</div>
    <ul class="media-interviews" id="interview-track" data-carousel>${interviews}
    </ul>
  </section>` : ''}
  <div class="container media-footer-actions">
    <p class="media-empty" data-media-empty hidden>${esc(l.empty)}</p>
    <button class="btn media-more" type="button" data-fresh-more hidden>${esc(l.more)}</button>
  </div>
</div>`;
}

export function articlePage(a, site) {
  const l = a.labels;
  const tocId = a.toc_extra ? a.toc_extra.id : 'remember';
  const ref = (href) => (href && href.startsWith('/media/') ? { href, data: ' data-link' } : { href: href ? siteHref(site, href) : '', data: '' });
  return `<article class="article">
  <header class="container article__head">
    <a class="article__back" href="/" data-link><span aria-hidden="true">←</span> ${esc(l.back)}</a>
    <p class="article__crumbs">${a.breadcrumbs.map(esc).join(' <span aria-hidden="true">/</span> ')}</p>
    <h1 class="article__title">${esc(a.title)}</h1>
    <p class="article__lead">${esc(a.lead)}</p>
    <div class="article__actions" data-article-actions></div>
    <p class="article__meta"><span>${esc(l.author)}: ${esc(a.author)}</span><span>${esc(ruDate(a.date))} &nbsp;·&nbsp; ${a.read} ${esc(plural(a.read, l.read_forms))} чтения</span></p>
  </header>
  <figure class="container article__figure">
    <img class="article__cover" src="${esc(a.image)}" alt="${esc(a.image_alt)}" width="1782" height="690" fetchpriority="high" decoding="async">
    ${blank(a.caption) ? '' : `<figcaption class="article__caption">${esc(a.caption)}</figcaption>`}
  </figure>
  <div class="container article__body">
    <nav class="article__toc" aria-label="${esc(l.toc)}" data-toc>
      <p class="article__toc-title">${esc(l.toc)}</p>
      <ol class="article__toc-list">${a.sections.map((s) => `
        <li><a href="#${esc(s.id)}" data-toc-link>${esc(s.title)}</a></li>`).join('')}${a.toc_extra ? `
        <li class="article__toc-extra"><a href="#${esc(a.toc_extra.id)}" data-toc-link>${esc(a.toc_extra.label)}</a></li>` : ''}
      </ol>
    </nav>
    <div class="article__content">${a.sections.map((s) => `
      <section class="article__section" id="${esc(s.id)}" aria-labelledby="${esc(s.id)}-h" data-toc-section>
        <h2 class="article__h2" id="${esc(s.id)}-h">${esc(s.title)}</h2>${s.paragraphs.map((t) => `
        <p>${esc(t)}</p>`).join('')}
      </section>`).join('')}
      <aside class="article__callout" id="${esc(tocId)}" data-toc-section><p>${esc(a.callout)}</p></aside>
    </div>
  </div>
  <section class="container article__comments" aria-labelledby="comments-title" data-comments></section>
  ${(a.related || []).length ? `<section class="container article__related" aria-labelledby="article-related">
    <h2 class="article__related-title" id="article-related">${esc(l.related)}</h2>
    <ul class="article__related-grid">${a.related.map((r) => { const t = ref(r.href); const tag = t.href ? 'a' : 'div'; return `
      <li class="article__related-card">
        <${tag} class="article__related-link"${t.href ? ` href="${esc(t.href)}"${t.data}` : ''}>
          <img class="article__related-img" src="${esc(r.image)}" alt="" width="882" height="320" loading="lazy" decoding="async">
          <span class="article__related-cat">${esc(r.category)}</span>
          <span class="article__related-name">${esc(r.title)}</span>
        </${tag}>
      </li>`; }).join('')}
    </ul>
  </section>` : ''}
</article>`;
}

export function authDialog() {
  return `<dialog class="dialog" id="auth-dialog" aria-labelledby="auth-title">
  <form class="dialog__form" data-auth-form novalidate>
    <div class="dialog__head">
      <h3 id="auth-title" class="dialog__title" data-auth-title>Вход</h3>
      <button class="dialog__close" type="button" data-dialog-close aria-label="Закрыть">${icon('close')}</button>
    </div>
    <div class="field" data-auth-name hidden>
      <label class="field__label" for="auth-name">Имя</label>
      <input class="field__input" id="auth-name" name="name" type="text" autocomplete="name" maxlength="60">
    </div>
    <div class="field">
      <label class="field__label" for="auth-email">Почта</label>
      <input class="field__input" id="auth-email" name="email" type="email" autocomplete="email" required>
    </div>
    <div class="field">
      <label class="field__label" for="auth-password">Пароль</label>
      <input class="field__input" id="auth-password" name="password" type="password" autocomplete="current-password" minlength="8" required>
    </div>
    <p class="dialog__note" data-auth-error role="alert" hidden></p>
    <button class="btn btn--accent btn--block" type="submit" data-auth-submit>Войти</button>
    <p class="dialog__note"><button class="auth-switch" type="button" data-auth-switch>Нет аккаунта? Зарегистрироваться</button></p>
  </form>
</dialog>`;
}

export function favoritesPage(posts, user) {
  if (!user) {
    return `<section class="container favorites"><h1 class="article__title">Избранное</h1>
      <p class="favorites__empty">Войдите, чтобы сохранять статьи и видеть их здесь.</p>
      <button class="btn btn--accent" type="button" data-auth-open>Войти</button></section>`;
  }
  const cards = posts.map((p) => `
      <li class="media-card">
        ${img(p.image, 'media-card__img', 428, 383)}
        ${title('h3', 'media-card__title', p.title, p.href)}
        <p class="media-card__text">${esc(p.text)}</p>
        <button class="favorites__remove" type="button" data-unfavorite="${esc(p.slug)}">Убрать из избранного</button>
      </li>`).join('');
  return `<section class="container favorites"><h1 class="article__title">Избранное</h1>${posts.length
    ? `<ul class="media-grid">${cards}</ul>`
    : '<p class="favorites__empty">Пока пусто. Нажмите «В избранное» в любой статье.</p>'}</section>`;
}

export function actionsHtml(st) {
  return `<button class="act${st.liked ? ' is-on' : ''}" type="button" data-like aria-pressed="${st.liked}">
      <svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="${st.liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>
      <span>${st.likes}</span><span class="visually-hidden"> — нравится</span></button>
    <button class="act${st.favorite ? ' is-on' : ''}" type="button" data-favorite aria-pressed="${st.favorite}">
      <svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="${st.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4Z"/></svg>
      <span>${st.favorite ? 'В избранном' : 'В избранное'}</span></button>`;
}

export function commentsHtml(st, user) {
  const form = user
    ? `<form class="comment-form" data-comment-form novalidate>
        <label class="visually-hidden" for="comment-body">Комментарий</label>
        <textarea class="field__input comment-form__text" id="comment-body" name="body" rows="3" maxlength="1000" placeholder="Ваш комментарий"></textarea>
        <p class="dialog__note" data-comment-error role="alert" hidden></p>
        <button class="btn btn--accent" type="submit">Отправить</button>
      </form>`
    : '<p class="comments__hint">Войдите, чтобы оставить комментарий. <button class="auth-switch" type="button" data-auth-open>Войти</button></p>';
  const list = st.comments.map((c) => `
      <li class="comment">
        <p class="comment__head"><span class="comment__name">${esc(c.name)}</span><span class="comment__date">${esc(ruDate(String(c.created_at).slice(0, 10)))}</span>${c.mine ? `<button class="comment__delete" type="button" data-comment-delete="${c.id}">Удалить</button>` : ''}</p>
        <p class="comment__body">${esc(c.body)}</p>
      </li>`).join('');
  return `<h2 class="article__related-title" id="comments-title">Комментарии <span class="comments__count">${st.comments.length}</span></h2>
    ${form}
    ${st.comments.length ? `<ul class="comments">${list}</ul>` : '<p class="comments__hint">Пока нет комментариев.</p>'}`;
}
