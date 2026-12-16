---
title: App config
---

You can configure various aspects of your Hanami app using `config` in your app class.

```ruby
# config/app.rb

module Bookshelf
  class App < Hanami::App
    config.inflections do |inflections|
      inflections.acronym "WNBA"
    end
  end
end
```

You can also configure your app differently in different environments.

```ruby
# config/app.rb

module Bookshelf
  class App < Hanami::App
    environment(:production) do
      require "my_custom_middleware"
      config.middleware.use MyCustomMiddleware
    end
  end
end
```

See the [environments guide](//page/environments) for more detail.

Individual slices may also be configured. See the [slices guide](//page/slices) for more detail.

See below for a description of all available `config` methods.

## General

### `inflections`

Along with `inflector`, customizes your your app's string inflection rules. See the [inflector guide](//page/inflector) for more detail.

### `slices`

Specifies the slices to load. See the [slices guide](//page/slices) for more detail.

### `settings_store`

Sets the store that your app's settings are read from. By default, settings are read from `ENV`, then from `config/settings/[HANAMI_ENV].yml`, then from `config/settings/default.yml`. See the [settings guide](//page/settings) for more detail.

## Code loading

### `root`

Sets the root for the app or slice. For the app, defaults to `Dir.pwd`. For slices, defaults to the slice's name under the `/slices/` directory.

The root is used for locating the code to be loaded by the app. See the [autoloading guide](//page/autoloading) and the [containers and components guide](//page/container-and-components) for more detail.

### `shared_app_component_keys`

Sets the keys for the app components to be automatically imported into each slice. See the [slices guide](//page/slices) for more detail.

### `no_auto_register_paths`

Sets an array of paths (relative to the root of the app or any slice) to be excluded from component auto-registration. Defaults to `["entities"]`. See the [containers and components guide](//page/container-and-components) for more detail.

### `reloading.enabled`

Sets whether the app can be reloaded in place, using `Hanami.app.reload`. Defaults to `true` in development and `false` in all other environments. This setting is app-wide, and must be set before the app is prepared. See the [code reloading guide](//page/code-reloading) for more detail.

### `reloading.watch_dirs`

Sets the directories that the server watches for changes in development. When a file in one of these directories changes, the server reloads the app. Defaults to `["app", "config", "lib", "slices"]`. See the [code reloading guide](//page/code-reloading#watching-other-directories) for more detail.

## Router

### `base_url`

Sets the base URL for the app's web server. This is used when building URLs for named routes. Defaults to `"http://0.0.0.0:2300"`. See the [routes guide](//guide/routing) for more detail.

### `middleware`

Configures the Rack middleware stack to be used by the app's router. This middleware runs for every request, before routing. Defaults to an empty middleware stack.

To add middleware for only some of your routes, call `use` inside a block in your routes instead. See [Router middleware](//guide/actions/rack-integration#router-middleware).

Add a middleware with `use`:

```ruby
# config/app.rb
config.middleware.use MyMiddleware, "middleware", "args", "here"
```

Use the `before:` or `after:` options to insert a middleware at a particular point in the stack:

```ruby
# config/app.rb
config.middleware.use MyMiddleware, before: AlreadyAddedMiddleware
```

If you configure actions to use the `:json` format, then `Hanami::Middleware::BodyParser` will be added automatically and configured to parse JSON request bodies.

## Actions

Sets the configuration to be used by all actions in the app.

```ruby
# config/app.rb
config.actions.format :json
```

See the [actions guide](//guide/actions) for more detail.
