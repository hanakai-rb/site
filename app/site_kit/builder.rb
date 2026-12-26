# frozen_string_literal: true

require "fileutils"
require "json"
require "pathname"
require "rack/request"

module Site
  module SiteKit
    # Writes the site kit: the site's header, footer and design assets, for other sites on
    # hanakai.org (such as the API docs). See docs/site-kit.md.
    #
    # The kit goes in tmp/, not build/, so the site never deploys it. CI publishes it on the
    # site-kit branch with bin/publish-site-kit.
    #
    # The same sources must give the same files, so that a push that does not change the kit
    # publishes nothing. So do not put anything in the kit that changes on each build, such as the
    # site commit.
    #
    # The footer's year is the one exception. The daily CI run publishes the kit with the new year.
    class Builder
      include Deps[
        header_view: "views.site_kit.header",
        footer_view: "views.site_kit.footer",
        scripts_view: "views.site_kit.scripts",
        logo_view: "views.site_kit.logo"
      ]

      # The kit format version. The manifest has it as `format`.
      #
      # Increment this when you change the kit in a way that breaks the sites that use it, such as
      # when you remove a file or a manifest key.
      #
      # Each of those sites lists the formats that it knows. Its build fails on a kit with any other
      # format, so it never deploys pages with a kit that it cannot use.
      FORMAT_VERSION = 1

      # Where `rake site_kit:build` writes the kit.
      OUTPUT_DIR = App.root.join("tmp/site-kit")

      # The page that the header is rendered for. That page's nav item is active in the kit's header.
      #
      # Every site that uses the kit gets this item active. Today the only such site is the API
      # docs, which belong under "Learn".
      #
      # If a site in another section uses the kit, render one header for each section instead (such
      # as `header-learn.html`), list them in the manifest, and increment FORMAT_VERSION.
      ACTIVE_PATH = "/learn"

      LOGOS = %w[hanakai hanami dry rom].freeze

      CSS_DIR = App.root.join("app/assets/css")
      FONTS_DIR = App.root.join("app/assets/fonts")
      PROJECTS_FILE = App.root.join("content/projects.yml")

      # Lines in the CSS sources that run the site's own Tailwind build, such as
      # `@source "../../templates"`. The manifest lists them as `tailwind_build_lines`.
      #
      # A site that uses the kit compiles the CSS sources with its own Tailwind build, because
      # Tailwind builds only the classes in the templates that it scans. These lines point to this
      # repo's templates, so that site replaces them with its own.
      TAILWIND_BUILD_LINE = /\A\s*@(import\s+["']tailwindcss["']|source\b)/

      # @param output_dir [String, Pathname] the kit directory; replaced if it exists
      # @param assets_dir [String, Pathname] the compiled assets (public/assets)
      def call(assets_dir:, output_dir: OUTPUT_DIR)
        dir = Pathname(output_dir)
        FileUtils.rm_rf(dir)

        write_layout(dir)
        write_logos(dir)
        copy_css(dir)
        copy_fonts(dir)
        copy_js(dir, assets_dir)
        copy(PROJECTS_FILE, dir.join("projects.yml"))
        write_manifest(dir)

        dir
      end

      private

      def write_layout(dir)
        context = Views::Context.new(request: Rack::Request.new("PATH_INFO" => ACTIVE_PATH))

        write(dir.join("header.html"), header_view.call(context:))
        write(dir.join("footer.html"), footer_view.call(context:))
        write(dir.join("scripts.html"), scripts_view.call(context:))
      end

      def write_logos(dir)
        LOGOS.each do |name|
          write(dir.join("logos/#{name}.svg"), logo_view.call(name:))
          write(dir.join("logos/#{name}-animated.svg"), logo_view.call(name:, animated: true))
        end
      end

      def copy_css(dir)
        CSS_DIR.glob("*.css").each do |path|
          copy(path, dir.join("css", path.basename))
        end
      end

      def copy_fonts(dir)
        FONTS_DIR.glob("**/*").select(&:file?).each do |path|
          copy(path, dir.join("fonts", path.relative_path_from(FONTS_DIR)))
        end
      end

      def copy_js(dir, assets_dir)
        JsBundle.new(assets_dir).files.each do |name, path|
          copy(path, dir.join("js", name))
        end
      end

      def write_manifest(dir)
        manifest = {
          format: FORMAT_VERSION,
          tailwind_build_lines: tailwind_build_lines,
          files: dir.glob("**/*").select(&:file?).map { |path|
            path.relative_path_from(dir).to_s
          }.sort
        }

        write(dir.join("manifest.json"), JSON.pretty_generate(manifest))
      end

      # Returns the Tailwind build lines in each CSS source, keyed by kit path.
      def tailwind_build_lines
        CSS_DIR.glob("*.css").sort.to_h { |path|
          lines = path.readlines(chomp: true).grep(TAILWIND_BUILD_LINE)
          ["css/#{path.basename}", lines]
        }.reject { |_, lines| lines.empty? }
      end

      def write(path, content)
        FileUtils.mkdir_p(path.dirname)
        path.write("#{content.to_s.strip}\n")
      end

      def copy(source, destination)
        FileUtils.mkdir_p(destination.dirname)
        FileUtils.cp(source, destination)
      end
    end
  end
end
