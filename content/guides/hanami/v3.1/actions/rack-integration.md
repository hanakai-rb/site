---
title: Rack integration
---

## Rack environment

Actions offer a high level API built on top of [Rack](https://github.com/rack/rack). To access the raw data from the Rack environment within an action, use `request.env`.

```ruby
module Bookshelf
  module Actions
    module Books
      class Show < Bookshelf::Action
        def handle(request, response)
          request.env

          request.env["REQUEST_METHOD"] #=> GET
          request.env["PATH_INFO"] #=> /books/1
        end
      end
    end
  end
end
```

## Rack middleware

Hanami mounts a thin default middleware stack. Additional middleware can be mounted either at application level or in the router.

### Inspecting the middleware stack

Use the `hanami middleware` command to inspect the Rack middleware stack.

```shell
$ bundle exec hanami middleware

/    Dry::Monitor::Rack::Middleware (instance)
```

### Application-level middleware

To add middleware at an application level, use the `middleware` config on your app:

```ruby
# config/app.rb

module Bookshelf
  class App < Hanami::App
    config.middleware.use Rack::Auth::Basic
  end
end
```

```shell
$ bundle exec hanami middleware

/    Dry::Monitor::Rack::Middleware (instance)
/    Rack::Auth::Basic
```

Middleware will be included in the stack in the order in which it's added.

```ruby
# config/app.rb

module Bookshelf
  class App < Hanami::App
    config.middleware.use Rack::Auth::Basic
    config.middleware.use Rack::MethodOverride
  end
end
```

```shell
$  bundle exec hanami middleware

/    Dry::Monitor::Rack::Middleware (instance)
/    Rack::Auth::Basic
/    Rack::MethodOverride
```

If needed, you can use `before:` or `after:` to insert a middleware at a particular point in the stack:

```ruby
# config/app.rb

module Bookshelf
  class App < Hanami::App
    config.middleware.use Rack::Auth::Basic
    config.middleware.use Rack::MethodOverride
    config.middleware.use Rack::ShowStatus, before: Rack::Auth::Basic
  end
end
```

```shell
$  bundle exec hanami middleware

/    Dry::Monitor::Rack::Middleware (instance)
/    Rack::ShowStatus
/    Rack::Auth::Basic
/    Rack::MethodOverride
```

## Router middleware

You can also add middleware in your routes, in `config/routes.rb`. Call `use` outside any block to add middleware for every request. It runs after the middleware from your app config.

```ruby
# config/routes.rb

module Bookshelf
  class Routes < Hanami::Routes
    use Rack::Runtime

    root { "Hello from Hanami" }
  end
end
```

### Middleware for specific routes

To add middleware for only some of your routes, call `use` inside a `scope` or `slice` block. The middleware runs for the routes you define in that block.

```ruby
# config/routes.rb

module Bookshelf
  class Routes < Hanami::Routes
    use Rack::Runtime

    root { "Hello from Hanami" }

    scope "restricted" do
      use Rack::Auth::Basic

      get "/page" do
        "Some restricted content"
      end
    end

    slice :admin, at: "/admin" do
      use Rack::Auth::Basic

      get "/books", to: "books.index"
    end
  end
end
```

```shell
$ bundle exec hanami middleware

/              Dry::Monitor::Rack::Middleware (instance)
/              Rack::Runtime
/restricted    Rack::Auth::Basic
/admin         Rack::Auth::Basic
```

Here, `Rack::Auth::Basic` runs for `/restricted/page` and `/admin/books`, but not for the root route.

Middleware in a block runs for every route in the block, whether you define the route before or after the `use` call. It doesn't run for routes outside the block, even when their paths start with the block's path:

```ruby
scope "admin" do
  use AdminAuthentication

  get "/dashboard", to: "admin.dashboard" # Runs AdminAuthentication
end

get "/admin/login", to: "sessions.new" # Doesn't run AdminAuthentication
```

If you have more than one block with the same path, they share their middleware. When you nest blocks, the outer block's middleware runs first.

To add middleware to some routes without changing their paths or names, use `scope` without a path:

```ruby
scope do
  use RateLimit

  post "/sign_in", to: "sessions.create"
end
```

Each `scope` without a path has its own middleware, which it doesn't share with any other block.

When a request matches no route, Hanami runs the middleware of the deepest block that matches the request's path, then returns the 404. So authentication in `scope "admin"` also covers unknown paths, like `/admin/missing`.

### Middleware for resources

You can also call `use` inside `resources` and `resource` blocks, and inside `member` and `collection` blocks:

```ruby
# config/routes.rb

module Bookshelf
  class Routes < Hanami::Routes
    resources :books do
      # Runs for every route in the resource, including nested resources
      use SignIn

      member do
        # Runs for show, edit, update, destroy and the routes in this block
        use OwnerCheck

        post "/publish", to: "books.publish", as: :publish
      end

      collection do
        # Runs for index, new, create and the routes in this block
        use RateLimit

        get "/search", to: "books.search", as: :search
      end
    end
  end
end
```

The `resources` block's middleware runs first, then the middleware from the `member` or `collection` block.

### When router middleware runs

Middleware from your app config, and from `use` outside any block, runs _before_ routing. Middleware in a block runs _after_ the router chooses a route, just before the action.

This means middleware in a block can't send a request to a different route. If it changes the request's method, your app responds with 405 Method Not Allowed. If your middleware needs to change how a request is routed, add it with `config.middleware.use` instead. This is how Hanami adds `Rack::MethodOverride`, which lets HTML forms send `PATCH` and `DELETE` requests.

## Using config.ru

Middleware can also be implemented in `config.ru`. This middleware will not be part of the Hanami application's middleware stack.

```ruby
# config.ru

require "hanami/boot"

use Rack::Static, :urls => ["/public"]

run Hanami.app
```
