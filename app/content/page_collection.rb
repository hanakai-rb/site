# frozen_string_literal: true

require "front_matter_parser"

module Site
  module Content
    class PageCollection
      # Returns the collection for the given root and base URL path.
      #
      # During a static build, this returns the same collection each time. Each collection keeps the
      # pages it has built, so every Markdown file is read and parsed once per process. This saves
      # a lot of work, because every guide page renders a nav that lists every page of every guide
      # in the same org and version.
      #
      # Outside a static build, this returns a new collection each time, so that content edits show
      # up on the next request.
      #
      # The build scripts in bin/ set the SITE_STATIC_BUILD environment variable.
      def self.for(root:, base_url_path:)
        return new(root:, base_url_path:) unless ENV["SITE_STATIC_BUILD"]

        @collections ||= {}
        @collections[base_url_path] ||= new(root:, base_url_path:)
      end

      attr_reader :root
      attr_reader :base_url_path

      def initialize(root:, base_url_path:)
        @root = root
        @base_url_path = base_url_path

        @pages = {}
      end

      def [](path)
        @pages.fetch(path) { @pages[path] = build_page(path) }
      end

      def all
        paths.map { self[it] }
      end

      def to_a = all

      def nested(paths = nested_paths)
        paths.map { |(path, child_paths)|
          [self[path], nested(child_paths)]
        }
      end

      def paths
        @paths ||= index_page.front_matter
          .fetch(PAGES_FRONTMATTER_KEY, [])
          .then { flatten_paths(it) }
          .then { it.prepend(INDEX_PAGE_PATH) }
      end

      def keys = paths

      def nested_paths
        @paths_hash ||= index_page.front_matter
          .fetch(PAGES_FRONTMATTER_KEY, [])
          .map { nest_path(it) }
          .then { it.prepend([INDEX_PAGE_PATH, []]) }
      end

      private

      def build_page(path)
        file_path = "#{root.join(path)}.md"

        begin
          # Read file with explicit UTF-8 encoding
          content = File.read(file_path, encoding: "UTF-8")
          parsed_file = FrontMatterParser::Parser.new(:md).call(content)
        rescue Errno::ENOENT
          raise Content::NotFoundError, file_path
        end

        Content::Page.new(
          url_base: base_url_path,
          url_path: (path == INDEX_PAGE_PATH) ? base_url_path : File.join(base_url_path, path),
          front_matter: parsed_file.front_matter,
          content: parsed_file.content,
          source_dir: root.to_s,
          source_file_path: file_path
        )
      end

      def flatten_paths(paths, prefix = nil)
        paths.each_with_object([]) { |path, memo|
          if path.is_a?(String)
            memo.push([prefix, path].compact.join("/"))
          elsif path.is_a?(Hash) && path.length == 1
            memo.push(path.keys.first)
            memo.concat(flatten_paths(path.values.first, path.keys.first))
          else
            raise "Unsupported path format #{paths.inspect}"
          end
        }
      end

      def nest_path(path, prefix = nil)
        if path.is_a?(Hash) && path.length == 1
          [path.keys.first, nest_path(path.values.first, path.keys.first)]
        elsif path.is_a?(Array)
          path.map { nest_path(it, prefix) }
        elsif path.is_a?(String)
          [[prefix, path].compact.join("/"), []]
        else
          raise "Unsupported path format #{path.inspect}"
        end
      end

      def index_page
        self[INDEX_PAGE_PATH]
      end
    end
  end
end
