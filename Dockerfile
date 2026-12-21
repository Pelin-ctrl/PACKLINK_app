FROM ruby:3.2-slim

RUN apt-get update && apt-get install -y --no-install-recommends nodejs npm && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY Gemfile ./
RUN bundle config set without test && bundle install

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV RACK_ENV=production
EXPOSE 10000
CMD ["sh", "-c", "bundle exec rackup -o 0.0.0.0 -p ${PORT:-10000}"]
