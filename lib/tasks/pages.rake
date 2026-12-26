# frozen_string_literal: true

namespace :pages do
  desc "Build the static pages into the build directory"
  task :build do
    # This task must not boot the app. See Site::ParallelCrawler for the reason.
    require_relative "../site/parallel_crawler"

    Site::ParallelCrawler.new(parkfile: File.join(Dir.pwd, "Parkfile")).call
  end
end
