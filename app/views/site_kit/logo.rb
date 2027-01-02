# frozen_string_literal: true

module Site
  module Views
    module SiteKit
      # One logo as an SVG: the static logo, or with `animated: true` the animated logo.
      class Logo < View
        # An animated logo plays when the reader's pointer enters the nearest element around it
        # that matches this selector, such as a heading that holds the logo and a name. It is the
        # class that the site's own pages use. With no such element, the logo plays when the
        # pointer enters the logo.
        TRIGGER_SELECTOR = ".hk-project-heading"

        expose :name

        expose :animated do |animated: false|
          animated
        end

        expose :trigger_selector do
          TRIGGER_SELECTOR
        end
      end
    end
  end
end
