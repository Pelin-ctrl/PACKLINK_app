# frozen_string_literal: true

require "json"
require "fileutils"
require_relative "../api/media_store"

out = File.expand_path("../web/dist/api", __dir__)
FileUtils.mkdir_p(File.join(out, "articles"))
store = PacklinkMedia::MediaStore.new

write = lambda do |path, data|
  File.write(File.join(out, path), JSON.generate(data))
end

write.("media.json", store.overview)
write.("site.json", store.site)
store.slugs.each { |slug| write.("articles/#{slug}.json", store.article(slug)) }
puts "Exported #{Dir[File.join(out, 'articles', '*.json')].size} articles"
