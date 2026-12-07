---
title: Sessions
---

Sessions are disabled by default. To enable sessions, add a config like the following to your app:

```ruby
# config/app.rb

module Bookshelf
  class App < Hanami::App
    config.actions.sessions = :cookie, {
      key: "bookshelf.session",
      secret: settings.session_secret,
      expire_after: 60*60*24*365
    }
  end
end
```

For this to work, you will need to add a `session_secret` to your app settings. See [settings](//guide/app/settings) for more details.

```ruby
# config/settings.rb

module Bookshelf
  class Settings < Hanami::Settings
    setting :session_secret, constructor: Types::String
  end
end
```

## Using sessions

With sessions enabled, actions can set and read values from the session using the `response` and `request` objects.

```ruby

module Bookshelf
  module Actions
    module Books
      class Index < Bookshelf::Action
        def handle(request, response)
          # Setting a value in the session
          response.session[:user_id] = 1

          # Reading a value from the session
          request.session[:user_id] # => 1

          # Removing a value from the session
          request.session[:user_id] = nil
        end
      end
    end
  end
end
```

## CSRF protection

When you turn on sessions, Hanami also protects your actions from cross-site request forgery (CSRF). In this kind of attack, another site makes a user's browser send a request to your app, using that user's session.

To stop this, Hanami keeps a random token in each session. For every request that can change data (anything except GET, HEAD, OPTIONS and TRACE), your actions check that the request sends the same token. The token can come from a `_csrf_token` param or an `X-CSRF-Token` header.

The [form helpers](//guide/helpers/forms#csrf-protection) add the token to your forms for you. To send it from JavaScript, use `csrf_meta_tags` to add the token to your page, then send it in the header.

If the token is missing or wrong, Hanami clears the session and raises `Hanami::Action::InvalidCSRFTokenError`. In production, your app then shows its 422 [error page](//guide/views/rendering-errors).

This can happen to real users, such as when a form stays open after their session expires. To respond in a friendlier way, use [`handle_exception`](//page/exception-handling):

```ruby
# app/action.rb

module Bookshelf
  class Action < Hanami::Action
    handle_exception "Hanami::Action::InvalidCSRFTokenError" => :handle_invalid_csrf_token

    private

    def handle_invalid_csrf_token(request, response, exception)
      response.flash[:alert] = "Your session expired. Please try again."
      response.redirect_to "/"
    end
  end
end
```

Hanami doesn't check tokens in the test environment, so your tests don't need to send them.

### Skipping the check

To skip the check for one action, such as an endpoint for webhooks from another service, define a private `verify_csrf_token?` method that returns false:

```ruby
# app/actions/webhooks/create.rb

module Bookshelf
  module Actions
    module Webhooks
      class Create < Bookshelf::Action
        def handle(request, response)
          # ...
        end

        private

        def verify_csrf_token?(request, response)
          false
        end
      end
    end
  end
end
```

To turn off CSRF protection for all your actions, set `config.actions.csrf_protection = false` in your app.

## Session adapters

When configuring sessions, the first argument of the configuration is the adapter to use for session storage.

Specifying `:cookie`, as above, will use `Rack::Session::Cookie` for the session storage.

> [!TIP]
> The name of the session adapter is the underscored version of the class name under `Rack::Session` namespace. Example: `:cookie` for `Rack::Session::Cookie`.

To use a different adapter, for example `:redis`, add the `redis-rack` gem and specify the adapter as `:redis`.

> [!TIP]
> Custom storage technologies can be loaded via `require "rack/session/#{ adapter_name }"`.

The second argument passed to `sessions` is a hash of options to be passed to the chosen adapter.
