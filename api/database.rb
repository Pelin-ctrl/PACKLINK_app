# frozen_string_literal: true

require "pstore"
require "openssl"
require "securerandom"
require "fileutils"
require "time"

module PacklinkMedia
  class Database
    class Invalid < StandardError; end

    ITERATIONS = 120_000
    EMAIL = /\A[^@\s]{1,64}@[^@\s]{1,255}\.[^@\s]{2,}\z/.freeze

    def initialize(path)
      FileUtils.mkdir_p(File.dirname(path))
      @store = PStore.new(path, true)
      tx { nil }
    end

    def register(name:, email:, password:)
      name = name.to_s.strip
      email = email.to_s.strip.downcase
      raise Invalid, "name" if name.empty? || name.length > 60
      raise Invalid, "email" unless EMAIL.match?(email)
      raise Invalid, "password" if password.to_s.length < 8 || password.to_s.length > 200

      salt = SecureRandom.hex(16)
      hash = digest(password, salt)
      tx do
        raise Invalid, "email_taken" if @store[:users].values.any? { |u| u["email"] == email }

        id = (@store[:seq][:user] += 1)
        @store[:users][id] = { "id" => id, "name" => name, "email" => email, "password_hash" => hash, "salt" => salt, "created_at" => now }
        public_user(@store[:users][id])
      end
    end

    def authenticate(email:, password:)
      email = email.to_s.strip.downcase
      user = tx { @store[:users].values.find { |u| u["email"] == email } }
      hash = digest(password.to_s[0, 200], user ? user["salt"] : "0" * 32)
      return nil unless user && Rack::Utils.secure_compare(hash, user["password_hash"])

      public_user(user)
    end

    def user(id)
      u = tx { @store[:users][id] }
      u && public_user(u)
    end

    def like_counts
      tx { @store[:likes].keys.group_by { |(_, s)| s }.transform_values(&:size) }
    end

    def like_count(slug)
      tx { @store[:likes].keys.count { |(_, s)| s == slug } }
    end

    def liked?(user_id, slug)
      tx { @store[:likes].key?([user_id, slug]) }
    end

    def set_like(user_id, slug, on)
      toggle(:likes, user_id, slug, on)
    end

    def favorite?(user_id, slug)
      tx { @store[:favorites].key?([user_id, slug]) }
    end

    def set_favorite(user_id, slug, on)
      toggle(:favorites, user_id, slug, on)
    end

    def favorites(user_id)
      tx do
        @store[:favorites].select { |(uid, _), _| uid == user_id }.sort_by { |_, at| at }.reverse.map { |(_, slug), _| slug }
      end
    end

    def comments(slug)
      tx do
        @store[:comments].select { |c| c["slug"] == slug }.reverse.map do |c|
          author = @store[:users][c["user_id"]]
          c.merge("name" => author ? author["name"] : "—")
        end
      end
    end

    def add_comment(user_id, slug, body)
      body = body.to_s.strip
      raise Invalid, "body" if body.empty? || body.length > 1000

      tx do
        id = (@store[:seq][:comment] += 1)
        @store[:comments] << { "id" => id, "user_id" => user_id, "slug" => slug, "body" => body, "created_at" => now }
        id
      end
    end

    def delete_comment(user_id, id)
      tx do
        before = @store[:comments].size
        @store[:comments].reject! { |c| c["id"] == id && c["user_id"] == user_id }
        @store[:comments].size < before
      end
    end

    private

    def tx
      @store.transaction do
        @store[:users] ||= {}
        @store[:likes] ||= {}
        @store[:favorites] ||= {}
        @store[:comments] ||= []
        @store[:seq] ||= { user: 0, comment: 0 }
        yield
      end
    end

    def toggle(table, user_id, slug, on)
      tx do
        key = [user_id, slug]
        if on
          @store[table][key] ||= now
        else
          @store[table].delete(key)
        end
      end
      true
    end

    def now
      Time.now.utc.iso8601
    end

    def digest(password, salt)
      OpenSSL::PKCS5.pbkdf2_hmac(password.to_s, salt, ITERATIONS, 32, OpenSSL::Digest::SHA256.new).unpack1("H*")
    end

    def public_user(u)
      { "id" => u["id"], "name" => u["name"], "email" => u["email"] }
    end
  end
end
