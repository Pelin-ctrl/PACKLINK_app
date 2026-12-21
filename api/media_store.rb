# frozen_string_literal: true

require "yaml"
require "time"

module PacklinkMedia
  class MediaStore
    DATA = File.expand_path("../data", __dir__)
    MEDIA = File.join(DATA, "media.yml")
    ARTICLES = File.join(DATA, "articles.yml")
    SITE = File.join(DATA, "site.yml")

    def initialize(preview: false)
      @preview = preview
      @stamp = nil
      @media = nil
      @articles = nil
    end

    def site
      load!
      @site
    end

    def overview
      load!
      media = @media
      {
        "title" => media["title"],
        "lead" => media["lead"],
        "image" => media["image"],
        "labels" => media["labels"],
        "search" => { "label" => media["search_label"], "placeholder" => media["search_placeholder"], "button" => media["search_button"] },
        "tabs" => media["tabs"],
        "tabs_label" => media["tabs_label"],
        "quick_links" => media["quick_links"],
        "fresh_page_size" => media["fresh_page_size"],
        "focus" => with_href(media["focus"]),
        "actual" => media["actual"].map { |p| with_href(p) },
        "fresh" => media["fresh"].map { |p| with_href(p) },
        "interviews" => interviews
      }
    end

    def posts(category: nil, query: nil)
      load!
      list = [@media["focus"]] + @media["actual"] + @media["fresh"] + interviews
      list = list.map { |p| with_href(p) }
      list = list.select { |p| p["category"] == category } unless category.to_s.empty?
      q = query.to_s.strip.downcase
      list = list.select { |p| [p["title"], p["text"], p["person"], p["company"]].compact.join(" ").downcase.include?(q) } unless q.empty?
      list
    end

    def slugs
      load!
      article_slugs
    end

    def article_exists?(slug)
      load!
      article_slugs.include?(slug)
    end

    def article_cards(slugs)
      load!
      slugs.map do |slug|
        a = @articles["articles"].find { |x| x["slug"] == slug }
        next unless a

        { "title" => a["title"], "text" => a["lead"], "category" => a["category"], "image" => a["image"],
          "date" => a["date"], "read" => a["read"], "href" => "/media/#{slug}/", "slug" => slug }
      end.compact
    end

    def article(slug)
      load!
      a = @articles["articles"].find { |x| x["slug"] == slug }
      return nil unless a

      a.merge("labels" => @articles["labels"])
    end

    private

    def load!
      stamp = [MEDIA, ARTICLES, SITE].map { |f| File.mtime(f).to_f }
      return if stamp == @stamp

      @media = YAML.safe_load(File.read(MEDIA), permitted_classes: [], aliases: true)
      @articles = YAML.safe_load(File.read(ARTICLES), permitted_classes: [], aliases: true)
      @site = YAML.safe_load(File.read(SITE), permitted_classes: [], aliases: true)
      @site["site"]["url"] = ENV["PACKLINK_SITE_URL"] if ENV["PACKLINK_SITE_URL"]
      @stamp = stamp
    end

    def article_slugs
      @articles["articles"].map { |a| a["slug"] }
    end

    def with_href(post)
      href = post["href"].to_s
      slug = href[%r{/media/([^/]+)/?\z}, 1]
      post.merge("href" => slug && article_slugs.include?(slug) ? "/media/#{slug}/" : nil)
    end

    def interviews
      @media["interviews"].map do |iv|
        consent = iv["consent"].to_s.strip
        iv.merge("no_consent" => consent.empty?, "pending" => consent.casecmp("pending").zero?,
                 "embed" => embed_url(iv["video"]), "category" => "interviews")
      end.reject { |iv| iv["no_consent"] && !@preview }
    end

    def embed_url(url)
      u = url.to_s.strip
      return nil if u.empty?

      case u
      when %r{youtube(?:-nocookie)?\.com/embed/([\w-]{6,})}, %r{youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|live/)([\w-]{6,})}, %r{youtu\.be/([\w-]{6,})}
        "https://www.youtube-nocookie.com/embed/#{Regexp.last_match(1)}"
      when %r{rutube\.ru/(?:play/embed|video(?:/private)?|shorts)/([0-9a-f]{20,})}i
        "https://rutube.ru/play/embed/#{Regexp.last_match(1)}"
      when %r{runtime\.video\.cloud\.yandex\.net/player/video/([\w-]+)}
        "https://runtime.video.cloud.yandex.net/player/video/#{Regexp.last_match(1)}?autoplay=0&mute=0"
      when %r{(?:vk\.com|vkvideo\.ru)/video_ext\.php}
        u
      when %r{(?:vk\.com|vkvideo\.ru)/(?:.*[?&/]z=)?video(-?\d+)_(\d+)}
        "https://vk.com/video_ext.php?oid=#{Regexp.last_match(1)}&id=#{Regexp.last_match(2)}&hd=2"
      end
    end
  end
end
