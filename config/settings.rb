# frozen_string_literal: true

module Site
  class Settings < Hanami::Settings
    # Site URL (without trailing slash)
    setting :site_url,
      constructor: Types::String.optional.constructor(->(v) { v.sub(%r{/$}, "") }),
      default: "https://hanakai.org"

    setting :tinylytics_site_id

    # The origin of the Netlify site that serves the API docs, with no path or trailing slash. The
    # site proxies /api and every path under it to this origin (see Content::GenerateRedirects).
    setting :api_docs_origin,
      constructor: Types::String.constrained(format: %r{\Ahttps://[^/]+\z}),
      default: "https://hanakai-api.netlify.app"
  end
end
