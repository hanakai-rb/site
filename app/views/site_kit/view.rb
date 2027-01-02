# auto_register: false
# frozen_string_literal: true

module Site
  module Views
    module SiteKit
      # Base for the views that render the site kit (see Site::SiteKit::Builder).
      #
      # These views inherit from Hanami::View and not Site::View, because they render page parts
      # without the app layout, and so need none of the layout exposures (og:image, canonical URL).
      class View < Hanami::View
        config.layout = false
      end
    end
  end
end
