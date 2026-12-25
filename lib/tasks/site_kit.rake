# frozen_string_literal: true

# The site kit, for other sites on hanakai.org (see docs/site-kit.md).
# bin/build-site-kit runs this task after it compiles the assets.
namespace :site_kit do
  desc "Write the site kit to tmp/site-kit/ (needs compiled assets)"
  task :build do
    require "hanami/prepare"

    dir = Site::App["site_kit.builder"].call(assets_dir: "public/assets")

    puts "==> Wrote the site kit to #{dir.relative_path_from(Site::App.root)}/"
  end
end
