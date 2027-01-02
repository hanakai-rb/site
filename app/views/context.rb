# auto_register: false
# frozen_string_literal: true

module Site
  module Views
    class Context < Hanami::View::Context
      include Deps[_settings: "settings"]

      def site_url = _settings.site_url
      def tinylytics_site_id = _settings.tinylytics_site_id

      # Returns an id for an element, such as "wiggle-1", that is unique within one render. Each
      # render gets its own copy of the context, so the count starts again on each page, and the
      # same page always gets the same ids.
      def next_dom_id(prefix)
        @_dom_id_count = (@_dom_id_count || 0) + 1
        "#{prefix}-#{@_dom_id_count}"
      end
    end
  end
end
