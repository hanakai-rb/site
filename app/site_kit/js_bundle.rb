# auto_register: false
# frozen_string_literal: true

require "json"
require "pathname"

module Site
  module SiteKit
    # The compiled JS bundle in a compiled assets directory (public/assets): the app.js entry point,
    # the chunks that it imports, and their source maps.
    #
    # The compiled files have content-hashed names. The entry point gets the stable name "app.js".
    # The chunks keep their names, because the entry point imports them by those names. The source
    # maps keep the names that the comments at the end of the JS files give them.
    class JsBundle
      ENTRY = "app.js"

      # Matches the relative imports that esbuild writes, such as `import("./chunk-ABC123.js")`.
      IMPORT_PATTERN = %r{["']\./([\w.-]+\.js)["']}

      # Matches the comment that esbuild writes at the end of a JS file to name its source map,
      # such as `//# sourceMappingURL=app-ABC123.js.map`.
      SOURCE_MAP_PATTERN = %r{^//# sourceMappingURL=([\w.-]+\.map)$}

      def initialize(assets_dir)
        @assets_dir = Pathname(assets_dir)
      end

      # Returns a hash of kit file names to compiled source paths.
      def files
        entry_name = File.basename(manifest.fetch(ENTRY).fetch("url"))

        js = {ENTRY => assets_dir.join(entry_name)}.merge(
          imports(entry_name).sort.to_h { |name| [name, assets_dir.join(name)] }
        )

        js.merge(source_maps(js.values))
      end

      private

      attr_reader :assets_dir

      def manifest
        JSON.parse(assets_dir.join("assets.json").read)
      end

      def source_maps(paths)
        paths.filter_map { |path| path.read[SOURCE_MAP_PATTERN, 1] }.sort.to_h { |name|
          [name, assets_dir.join(name)]
        }
      end

      def imports(name, found = Set.new)
        assets_dir.join(name).read.scan(IMPORT_PATTERN).flatten.each do |import|
          imports(import, found) if found.add?(import)
        end

        found
      end
    end
  end
end
