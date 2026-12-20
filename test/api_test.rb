# frozen_string_literal: true

ENV["RACK_ENV"] = "test"
require "tmpdir"
ENV["MEDIA_DB"] = File.join(Dir.mktmpdir, "test.pstore")
ENV["SESSION_SECRET"] = "t" * 64
require "minitest/autorun"
require "rack/test"
require "json"
require_relative "../api/app"

class ApiTest < Minitest::Test
  include Rack::Test::Methods

  def app
    PacklinkMedia::App
  end

  def test_overview_has_sections
    get "/api/media"
    assert last_response.ok?
    data = JSON.parse(last_response.body)
    assert_equal "Медиа", data["title"]
    refute_empty data["fresh"]
    assert_equal 6, data["tabs"].size
  end

  def test_interviews_without_consent_are_hidden
    get "/api/media"
    interviews = JSON.parse(last_response.body)["interviews"]
    assert interviews.all? { |iv| !iv["no_consent"] }
  end

  def test_article_by_slug
    get "/api/articles/menshe-kraski-bolshe-bumagi"
    assert last_response.ok?
    data = JSON.parse(last_response.body)
    assert_equal "Меньше краски — больше бумаги", data["title"]
    assert_equal 3, data["sections"].size
  end

  def test_site_has_nav
    get "/api/site"
    assert_equal 1, JSON.parse(last_response.body)["nav"].size
  end

  def test_five_fresh_articles_all_exist
    get "/api/media"
    fresh = JSON.parse(last_response.body)["fresh"]
    assert_equal 5, fresh.size
    fresh.each do |post|
      refute_nil post["href"], post["title"]
      get "/api/articles/#{post['href'].split('/').last}"
      assert last_response.ok?, post["title"]
    end
  end

  def test_unknown_article_is_404
    get "/api/articles/nope"
    assert_equal 404, last_response.status
  end

  def test_posts_filter_by_category
    get "/api/posts", category: "interviews"
    posts = JSON.parse(last_response.body)["posts"]
    assert posts.all? { |p| p["category"] == "interviews" }
  end

  def test_search_finds_title
    get "/api/posts", q: "вместо трёх"
    posts = JSON.parse(last_response.body)["posts"]
    assert posts.any? { |p| p["title"].include?("Одна коробка") }
  end
end
