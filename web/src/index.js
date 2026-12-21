import './site.css';
import './extra.css';
import { header, footer, mediaPage, articlePage, authDialog, favoritesPage, actionsHtml, commentsHtml } from './html';
import { initBurger, initMedia, initToc } from './behaviors';
import { get, call, rebase, routePath, READ_ONLY } from './api';

let siteData;
let user = null;
let mode = 'login';

const ERRORS = {
  bad_credentials: 'Неверная почта или пароль.',
  email_taken: 'Эта почта уже зарегистрирована.',
  email: 'Проверьте адрес почты.',
  password: 'Пароль должен быть не короче 8 символов.',
  name: 'Укажите имя (до 60 символов).',
  body: 'Комментарий должен быть от 1 до 1000 символов.',
  too_many: 'Слишком много попыток. Попробуйте через несколько минут.'
};
const errorText = (e) => ERRORS[e.code] || 'Не получилось. Попробуйте ещё раз.';

async function loadUser() {
  if (READ_ONLY) { user = null; return; }
  try { user = (await get('/api/me')).user; } catch (e) { user = null; }
}

async function renderArticleExtras(slug) {
  const actions = document.querySelector('[data-article-actions]');
  const comments = document.querySelector('[data-comments]');
  if (!actions || !comments) return;
  let state = await get(`/api/articles/${encodeURIComponent(slug)}/state`);
  const paint = () => {
    actions.innerHTML = actionsHtml(state);
    comments.innerHTML = commentsHtml(state, user);
    const form = comments.querySelector('[data-comment-form]');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const err = form.querySelector('[data-comment-error]');
        err.hidden = true;
        try {
          state = await call('POST', `/api/articles/${encodeURIComponent(slug)}/comments`, { body: form.elements.body.value });
          paint();
        } catch (ex) { err.textContent = errorText(ex); err.hidden = false; }
      });
    }
    comments.querySelectorAll('[data-comment-delete]').forEach((b) => b.addEventListener('click', async () => {
      try {
        await call('DELETE', `/api/comments/${b.dataset.commentDelete}`);
        state = await get(`/api/articles/${encodeURIComponent(slug)}/state`);
        paint();
      } catch (ex) { }
    }));
  };
  const toggle = (what) => async () => {
    if (!user) { openAuth(); return; }
    const on = what === 'like' ? !state.liked : !state.favorite;
    try { state = await call(on ? 'PUT' : 'DELETE', `/api/articles/${encodeURIComponent(slug)}/${what}`); paint(); } catch (ex) { }
  };
  paint();
  actions.addEventListener('click', (e) => {
    if (e.target.closest('[data-like]')) toggle('like')();
    else if (e.target.closest('[data-favorite]')) toggle('favorite')();
  });
}

async function renderFavorites() {
  let posts = [];
  if (user) posts = (await get('/api/favorites')).posts;
  const host = document.getElementById('main');
  host.innerHTML = rebase(favoritesPage(posts, user));
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-unfavorite]');
    if (!b) return;
    await call('DELETE', `/api/articles/${encodeURIComponent(b.dataset.unfavorite)}/favorite`);
    renderFavorites();
  }, { once: true });
}

async function route() {
  const app = document.getElementById('app');
  const article = /^\/media\/([^/]+)\/?$/.exec(routePath());
  const favorites = !READ_ONLY && /^\/favorites\/?$/.test(routePath());
  try {
    siteData = siteData || await get('/api/site');
    await loadUser();
    let body = '';
    if (article) body = articlePage(await get(`/api/articles/${encodeURIComponent(article[1])}`), siteData);
    else if (!favorites) body = mediaPage(await get('/api/media'));
    app.innerHTML = rebase(`<a class="skip-link" href="#main">${siteData.header.skip_link}</a>${header(siteData, user)}<main id="main">${body}</main>${footer(siteData)}${READ_ONLY ? '' : authDialog()}`);
    if (READ_ONLY) document.querySelectorAll('[data-article-actions], [data-comments]').forEach((n) => n.remove());
    document.body.classList.remove('nav-open');
    window.scrollTo(0, 0);
    if (article) document.title = `${document.querySelector('.article__title').textContent} — PACKLINK`;
    else document.title = `${favorites ? 'Избранное' : 'Медиа'} — PACKLINK`;
    initBurger();
    if (favorites) await renderFavorites();
    else if (article) { initToc(); if (!READ_ONLY) await renderArticleExtras(article[1]); } else initMedia();
    if (!READ_ONLY) initAuthDialog();
  } catch (e) {
    app.textContent = 'Не получилось загрузить. Проверьте соединение и обновите страницу.';
  }
}

function setMode(m) {
  mode = m;
  const dialog = document.getElementById('auth-dialog');
  const reg = m === 'register';
  dialog.querySelector('[data-auth-title]').textContent = reg ? 'Регистрация' : 'Вход';
  dialog.querySelector('[data-auth-submit]').textContent = reg ? 'Зарегистрироваться' : 'Войти';
  dialog.querySelector('[data-auth-switch]').textContent = reg ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться';
  dialog.querySelector('[data-auth-name]').hidden = !reg;
  dialog.querySelector('#auth-password').autocomplete = reg ? 'new-password' : 'current-password';
  dialog.querySelector('[data-auth-error]').hidden = true;
}

function openAuth() {
  const dialog = document.getElementById('auth-dialog');
  setMode('login');
  dialog.showModal();
  dialog.querySelector('#auth-email').focus();
}

function initAuthDialog() {
  const dialog = document.getElementById('auth-dialog');
  dialog.querySelector('[data-dialog-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.querySelector('[data-auth-switch]').addEventListener('click', () => setMode(mode === 'login' ? 'register' : 'login'));
  const form = dialog.querySelector('[data-auth-form]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = form.querySelector('[data-auth-error]');
    err.hidden = true;
    const data = { email: form.elements.email.value, password: form.elements.password.value };
    if (mode === 'register') data.name = form.elements.name.value;
    try {
      await call('POST', mode === 'register' ? '/api/auth/register' : '/api/auth/login', data);
      dialog.close();
      route();
    } catch (ex) { err.textContent = errorText(ex); err.hidden = false; }
  });
}

document.addEventListener('click', async (e) => {
  if (e.target.closest('[data-auth-open]')) { openAuth(); return; }
  if (e.target.closest('[data-logout]')) {
    await call('POST', '/api/auth/logout');
    route();
    return;
  }
  const a = e.target.closest('a[data-link]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  history.pushState(null, '', a.getAttribute('href'));
  route();
});
window.addEventListener('popstate', route);
document.documentElement.classList.add('js');
route();
