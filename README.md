# PACKLINK — «Медиа»

Мобильный веб-апп со статьями и интервью. Ruby (Sinatra) отдаёт данные, фронт собирается webpack.
Есть вход по почте и паролю, лайки, избранное и комментарии.

```bash
bundle install
npm install
npm run build
npm start        # http://localhost:4100
```

Тексты и интервью лежат в `data/*.yml`, пользователи и их действия — в `storage/media.pstore`. Тесты: `bundle exec rake test`.

## API

| Запрос | Что делает |
|---|---|
| `GET /api/media`, `/api/posts`, `/api/articles/:slug` | чтение статей |
| `POST /api/auth/register`, `/login`, `/logout`, `GET /api/me` | вход |
| `GET /api/articles/:slug/state` | лайки, избранное и комментарии статьи |
| `PUT` / `DELETE /api/articles/:slug/like`, `/favorite` | поставить и убрать |
| `POST /api/articles/:slug/comments`, `DELETE /api/comments/:id` | комментарии |
| `GET /api/favorites` | избранное пользователя |

Запросы на запись требуют заголовок `X-Requested-With: packlink`.
