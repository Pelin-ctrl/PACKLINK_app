# frozen_string_literal: true

ENV["RACK_ENV"] = "test"
require "tmpdir"
ENV["MEDIA_DB"] = File.join(Dir.mktmpdir, "users.pstore")
ENV["SESSION_SECRET"] = "t" * 64
require "minitest/autorun"
require "rack/test"
require "json"
require_relative "../api/app"

class UserTest < Minitest::Test
  include Rack::Test::Methods

  SLUG = "menshe-kraski-bolshe-bumagi"

  def app
    PacklinkMedia::App
  end

  def setup
    header "X-Requested-With", "packlink"
    PacklinkMedia::App::ATTEMPTS.clear
  end

  def post_json(path, data, method: :post)
    send(method, path, JSON.generate(data), "CONTENT_TYPE" => "application/json")
  end

  def body
    JSON.parse(last_response.body)
  end

  def sign_up(email = "anna#{rand(1_000_000)}@example.com")
    post_json "/api/auth/register", name: "Анна", email: email, password: "correct-horse"
    assert_equal 201, last_response.status
    email
  end

  def test_writes_need_the_custom_header
    header "X-Requested-With", nil
    post_json "/api/auth/register", name: "A", email: "a@example.com", password: "12345678"
    assert_equal 403, last_response.status
  end

  def test_register_login_logout
    email = sign_up
    get "/api/me"
    assert_equal "Анна", body["user"]["name"]
    post "/api/auth/logout"
    get "/api/me"
    assert_nil body["user"]
    post_json "/api/auth/login", email: email, password: "correct-horse"
    assert last_response.ok?
    get "/api/me"
    assert_equal email, body["user"]["email"]
  end

  def test_validation_and_duplicates
    post_json "/api/auth/register", name: "A", email: "bad", password: "12345678"
    assert_equal 422, last_response.status
    post_json "/api/auth/register", name: "A", email: "x@example.com", password: "short"
    assert_equal 422, last_response.status
    email = sign_up
    post_json "/api/auth/register", name: "B", email: email.upcase, password: "12345678"
    assert_equal 422, last_response.status
    assert_equal "email_taken", body["error"]
  end

  def test_wrong_password_is_rejected
    email = sign_up
    post "/api/auth/logout"
    post_json "/api/auth/login", email: email, password: "wrong-password"
    assert_equal 401, last_response.status
  end

  def test_login_is_rate_limited
    11.times { post_json "/api/auth/login", email: "nobody@example.com", password: "whatever1" }
    assert_equal 429, last_response.status
  end

  def test_like_and_favorite_need_login
    put "/api/articles/#{SLUG}/like"
    assert_equal 401, last_response.status
    put "/api/articles/#{SLUG}/favorite"
    assert_equal 401, last_response.status
    get "/api/favorites"
    assert_equal 401, last_response.status
  end

  def test_like_is_idempotent_and_counted
    sign_up
    before = (get("/api/articles/#{SLUG}/state"); body["likes"])
    2.times { put "/api/articles/#{SLUG}/like" }
    assert_equal before + 1, body["likes"]
    assert body["liked"]
    delete "/api/articles/#{SLUG}/like"
    assert_equal before, body["likes"]
    refute body["liked"]
  end

  def test_favorites_list
    sign_up
    put "/api/articles/#{SLUG}/favorite"
    assert body["favorite"]
    get "/api/favorites"
    assert_equal [SLUG], body["posts"].map { |p| p["slug"] }
    delete "/api/articles/#{SLUG}/favorite"
    get "/api/favorites"
    assert_empty body["posts"]
  end

  def test_comments_are_escaped_by_the_client_and_limited
    sign_up
    post_json "/api/articles/#{SLUG}/comments", body: "  Полезно!  "
    assert_equal 201, last_response.status
    assert_equal "Полезно!", body["comments"].first["body"]
    assert body["comments"].first["mine"]
    post_json "/api/articles/#{SLUG}/comments", body: "x" * 1001
    assert_equal 422, last_response.status
    post_json "/api/articles/#{SLUG}/comments", body: "   "
    assert_equal 422, last_response.status
  end

  def test_only_the_author_can_delete_a_comment
    sign_up
    post_json "/api/articles/#{SLUG}/comments", body: "Мой комментарий"
    id = body["comments"].first["id"]
    post "/api/auth/logout"
    sign_up
    delete "/api/comments/#{id}"
    assert_equal 404, last_response.status
    get "/api/articles/#{SLUG}/state"
    refute body["comments"].first["mine"]
    post "/api/auth/logout"
    get "/api/me"
    assert_nil body["user"]
  end

  def test_author_deletes_own_comment
    sign_up
    post_json "/api/articles/#{SLUG}/comments", body: "Удали меня"
    id = body["comments"].first["id"]
    delete "/api/comments/#{id}"
    assert last_response.ok?
    get "/api/articles/#{SLUG}/state"
    assert body["comments"].none? { |c| c["id"] == id }
  end

  def test_card_counts_follow_likes
    sign_up
    put "/api/articles/#{SLUG}/like"
    get "/api/media"
    card = body["fresh"].find { |post| post["href"].end_with?("#{SLUG}/") }
    assert_operator card["likes"], :>=, 1
  end

  def test_survives_an_emptied_database_file
    file = ENV["MEDIA_DB"]
    File.write(file, "")
    get "/api/media"
    assert last_response.ok?
  end

  def test_unknown_article
    sign_up
    put "/api/articles/nope/like"
    assert_equal 404, last_response.status
  end
end
