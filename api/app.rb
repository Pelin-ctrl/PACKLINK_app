# frozen_string_literal: true

require "sinatra/base"
require "json"
require "fileutils"
require "securerandom"
require_relative "media_store"
require_relative "database"

module PacklinkMedia
  class App < Sinatra::Base
    ROOT = File.expand_path("..", __dir__)
    DIST = File.join(ROOT, "web", "dist")

    set :show_exceptions, false
    set :raise_errors, false
    set :store, MediaStore.new(preview: ENV["MEDIA_PREVIEW"] == "1")
    set :host_authorization, permitted_hosts: [] if respond_to?(:host_authorization)
    set :db, Database.new(ENV.fetch("MEDIA_DB", File.join(ROOT, "storage", "media.pstore")))

    def self.session_secret
      return ENV["SESSION_SECRET"] if ENV["SESSION_SECRET"].to_s.length >= 32

      file = File.join(ROOT, "storage", "session_secret")
      unless File.exist?(file)
        FileUtils.mkdir_p(File.dirname(file))
        File.write(file, SecureRandom.hex(64))
        File.chmod(0o600, file)
      end
      File.read(file).strip
    end

    set :sessions, key: "packlink_media", httponly: true, same_site: :lax, expire_after: 60 * 60 * 24 * 30,
                   secure: ENV["RACK_ENV"] == "production", secret: session_secret

    ATTEMPTS = Hash.new { |h, k| h[k] = [] }
    AUTH_LIMIT = 10
    AUTH_WINDOW = 300

    before do
      headers "X-Content-Type-Options" => "nosniff", "Referrer-Policy" => "strict-origin-when-cross-origin"
    end

    before "/api/*" do
      content_type "application/json", charset: "utf-8"
      headers "Cache-Control" => "no-cache"
    end

    before "/api/*" do
      next if request.get? || request.head?

      halt 403, JSON.generate(error: "forbidden") unless request.env["HTTP_X_REQUESTED_WITH"] == "packlink"
    end

    helpers do
      def json_body
        raw = request.body.read(10_001).to_s
        halt 413, JSON.generate(error: "too_large") if raw.bytesize > 10_000
        data = JSON.parse(raw.empty? ? "{}" : raw)
        halt 400, JSON.generate(error: "bad_request") unless data.is_a?(Hash)
        data
      rescue JSON::ParserError
        halt 400, JSON.generate(error: "bad_request")
      end

      def current_user
        id = session[:user_id]
        @current_user ||= id && settings.db.user(id)
      end

      def require_user
        halt 401, JSON.generate(error: "unauthorized") unless current_user
        current_user
      end

      def article_slug
        slug = params["slug"].to_s
        halt 404, JSON.generate(error: "not_found") unless settings.store.article_exists?(slug)
        slug
      end

      def throttle!
        now = Time.now.to_f
        hits = ATTEMPTS[request.ip]
        hits.reject! { |t| now - t > AUTH_WINDOW }
        halt 429, JSON.generate(error: "too_many") if hits.size >= AUTH_LIMIT
        hits << now
      end

      def article_state(slug)
        db = settings.db
        user = current_user
        {
          likes: db.like_count(slug),
          liked: user ? db.liked?(user["id"], slug) : false,
          favorite: user ? db.favorite?(user["id"], slug) : false,
          comments: db.comments(slug).map do |c|
            { id: c["id"], name: c["name"], body: c["body"], created_at: c["created_at"], mine: !user.nil? && c["user_id"] == user["id"] }
          end
        }
      end
    end

    get "/api/me" do
      JSON.generate(user: current_user && current_user.slice("name", "email"))
    end

    post "/api/auth/register" do
      throttle!
      data = json_body
      begin
        user = settings.db.register(name: data["name"], email: data["email"], password: data["password"])
      rescue Database::Invalid => e
        halt 422, JSON.generate(error: e.message)
      end
      session.clear
      session[:user_id] = user["id"]
      status 201
      JSON.generate(user: user.slice("name", "email"))
    end

    post "/api/auth/login" do
      throttle!
      data = json_body
      user = settings.db.authenticate(email: data["email"], password: data["password"])
      halt 401, JSON.generate(error: "bad_credentials") unless user
      session.clear
      session[:user_id] = user["id"]
      JSON.generate(user: user.slice("name", "email"))
    end

    post "/api/auth/logout" do
      session.clear
      JSON.generate(ok: true)
    end

    get "/api/articles/:slug/state" do
      JSON.generate(article_state(article_slug))
    end

    put "/api/articles/:slug/like" do
      settings.db.set_like(require_user["id"], article_slug, true)
      JSON.generate(article_state(article_slug))
    end

    delete "/api/articles/:slug/like" do
      settings.db.set_like(require_user["id"], article_slug, false)
      JSON.generate(article_state(article_slug))
    end

    put "/api/articles/:slug/favorite" do
      settings.db.set_favorite(require_user["id"], article_slug, true)
      JSON.generate(article_state(article_slug))
    end

    delete "/api/articles/:slug/favorite" do
      settings.db.set_favorite(require_user["id"], article_slug, false)
      JSON.generate(article_state(article_slug))
    end

    post "/api/articles/:slug/comments" do
      user = require_user
      slug = article_slug
      begin
        settings.db.add_comment(user["id"], slug, json_body["body"])
      rescue Database::Invalid => e
        halt 422, JSON.generate(error: e.message)
      end
      status 201
      JSON.generate(article_state(slug))
    end

    delete "/api/comments/:id" do
      halt 404, JSON.generate(error: "not_found") unless settings.db.delete_comment(require_user["id"], params["id"].to_i)
      JSON.generate(ok: true)
    end

    get "/api/favorites" do
      JSON.generate(posts: settings.store.article_cards(settings.db.favorites(require_user["id"])))
    end

    get "/api/media" do
      overview = settings.store.overview
      counts = settings.db.like_counts
      count = ->(post) { post.merge("likes" => counts.fetch(post["href"].to_s.split("/").last.to_s, 0)) }
      overview["focus"] = count.(overview["focus"])
      overview["actual"] = overview["actual"].map(&count)
      overview["fresh"] = overview["fresh"].map(&count)
      JSON.generate(overview)
    end

    get "/api/site" do
      JSON.generate(settings.store.site)
    end

    get "/api/posts" do
      JSON.generate(posts: settings.store.posts(category: params["category"], query: params["q"]))
    end

    get "/api/articles/:slug" do
      article = settings.store.article(params["slug"])
      halt 404, JSON.generate(error: "not_found") unless article
      JSON.generate(article)
    end

    not_found do
      if request.path_info.start_with?("/api/")
        content_type "application/json", charset: "utf-8"
        JSON.generate(error: "not_found")
      else
        index = File.join(DIST, "index.html")
        if request.get? && File.exist?(index)
          status 200
          content_type "text/html", charset: "utf-8"
          send_file index
        else
          "Not found"
        end
      end
    end

    error do
      status 500
      content_type "application/json", charset: "utf-8"
      JSON.generate(error: "server")
    end

    get "/*" do
      pass if request.path_info.start_with?("/api/")

      rel = request.path_info.sub(%r{\A/}, "")
      file = File.expand_path(File.join(DIST, rel))
      if !rel.empty? && file.start_with?(DIST + File::SEPARATOR) && File.file?(file)
        cache = file.include?("/assets/") ? "public, max-age=31536000, immutable" : "no-cache"
        headers "Cache-Control" => cache
        send_file file
      else
        pass
      end
    end
  end
end
