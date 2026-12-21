---
title: "Hanami 3.1: Build. Reload. Repeat."
date: 2026-12-21 13:00:00 UTC
tags: announcements
author: Tim Riley
org: hanami
excerpt: >
  A new error page, in-place code reloading and a clearer CLI, all making for a better development loop.
---

Today we're excited to share **Hanami 3.1**! We've put a lot of care into Hanami's development loop for this release, and we think you'll feel the difference every time around.

When something goes wrong, a **new error page** shows you why, and once you've fixed it, your code **reloads in place**. The `hanami` CLI is **clearer to read**, and Hanami now runs on **JRuby**. Underneath it all, we've also strengthened Hanami's web stack, with streaming actions, views that do less work and catch more mistakes, clearer routing and params, and safer defaults across the framework.

## A new error page

Hanami 3.1 has an all new error page for development:

<p>
  <img src="/blog/assets/2026-12-21-hanami-3-1-build-reload-repeat/error-page-light.webp" alt="Hanami's new error page for a NoMethodError, “undefined method jion for an instance of Array”, with carets under the typo and a suggested fix: “Did you mean join?” Below are the backtrace, the source code around the error, the frame's local variables, and panels for the request and its headers" class="light-only">
  <img src="/blog/assets/2026-12-21-hanami-3-1-build-reload-repeat/error-page-dark.webp" alt="Hanami's new error page for a NoMethodError, “undefined method jion for an instance of Array”, with carets under the typo and a suggested fix: “Did you mean join?” Below are the backtrace, the source code around the error, the frame's local variables, and panels for the request and its headers" class="dark-only">
</p>

Every frame in the backtrace has its own console, so you can inspect your app's state at the exact point where it failed. The page also gives you:

- The full `cause` chain for your exception, along with `did_you_mean` suggestions and `error_highlight` carets.
- Links to open each file in your editor, including VS Code, Cursor, Zed and Sublime Text. Set `HANAMI_EDITOR` to choose yours.
- Search across the whole page, and a button to copy the entire error as Markdown, ready to paste into an issue.
- Your app's full list of routes when you hit a 404, along with a suggestion for the closest match: visit `/bookz/1` and it'll point you to `/books/:id`.

The page also shows your request params, session, cookies and headers. Hanami filters these with your app's `config.logger.filters`, so secrets stay hidden here just like in your logs.

Thank you to [Andrea Fomera](https://github.com/afomera) for building this page, and to [Max Wheeler](https://github.com/makenosound) for a joyous design that fits right in with the rest of the Hanakai family!

Our new page replaces Better Errors, which has served Hanami since 2018. Thank you to the [maintainers][better-errors-maintainers] for all their work over the years!

Learn more in our [error pages guide][error-pages-guide].

[error-pages-guide]: /learn/hanami/v3.1/app/error-pages
[better-errors-maintainers]: https://github.com/BetterErrors/better_errors/graphs/contributors

## Error diagnostics

With this new error page, we're also introducing **diagnostics**. With a diagnostic, your app or gem can explain its own errors right on the error page, and even offer a fix you can run with one click.

<p>
  <img src="/blog/assets/2026-12-21-hanami-3-1-build-reload-repeat/diagnostic-light.webp" alt="The error page showing a diagnostic for a Sequel::Error: titled “Database table missing”, it explains that a migration may not have run yet, and offers a “Run migrations” button, or the command to run it yourself" class="light-only">
  <img src="/blog/assets/2026-12-21-hanami-3-1-build-reload-repeat/diagnostic-dark.webp" alt="The error page showing a diagnostic for a Sequel::Error: titled “Database table missing”, it explains that a migration may not have run yet, and offers a “Run migrations” button, or the command to run it yourself" class="dark-only">
</p>

A diagnostic is a plain Ruby class:

```ruby
# app/diagnostics/missing_table.rb

module Bookshelf
  module Diagnostics
    class MissingTable
      MESSAGES = /probably doesn't exist|no such table|relation ".+" does not exist|Table '.+' doesn't exist/

      def initialize(exception, context)
        @exception = exception
      end

      def applies? = @exception.message.match?(MESSAGES)

      def title = "Database table missing"

      def explanation
        "This table doesn't exist in your database. You may have a migration that hasn't run yet."
      end

      def fix
        {name: "Run migrations", text: "Run `hanami db migrate` to apply your pending migrations."}
      end

      def run_fix
        `bundle exec hanami db migrate 2>&1`
      end
    end
  end
end
```

`applies?` decides whether the diagnostic matches the error. The page shows the `title`, `explanation` and `fix`, and `run_fix` runs when you click the fix's button.

Register your diagnostic in `config/diagnostics.rb`:

```ruby
Hanami::Diagnostics.register "Sequel::Error", Bookshelf::Diagnostics::MissingTable
```

If you maintain a gem, you can ship diagnostics too, using your gemspec metadata. Your users can then see your advice right next to the error.

For now, Hanami ships one diagnostic of its own: the routes list and closest match you see on a 404. We plan to add more in future releases.

The diagnostics API is experimental, and we'd love your help to shape it. Read the [error diagnostics guide][diagnostics-guide], give it a try, and let us know how you go.

[diagnostics-guide]: /learn/hanami/v3.1/app/error-pages#error-diagnostics

## In-place code reloading

Hanami no longer restarts your server to reload your code. Now `hanami dev` keeps one process running, and after a file changes, it reloads your app in place on the next request. No more waiting for your app to boot.

Reloading picks up new, changed, deleted and renamed files, across your Ruby code, templates and translations. Hanami checks your files only when a request comes in, so nothing runs in the background while you work.

If you change one of the few files that can't be reloaded (like `config/app.rb` or your `Gemfile`), Hanami tells you to restart, rather than leaving you to wonder why your change isn't showing up. And if your fresh code has an error, you'll see it right away on the new error page.

In `hanami console`, `reload` now reloads in place too, so you keep your session, local variables and all.

Underneath all of this is a new `Hanami.app.reload` API, which you can call from your own tools.

Our new reloader replaces Guard and Guard::Puma, which have reloaded Hanami apps since 2.0. Thank you to the [Guard maintainers][guard-maintainers] and [Jesse Cooke](https://github.com/jc00ke) for all their work over the years, and to [Andrea Fomera](https://github.com/afomera) for building their successor!

Learn more in our [code reloading guide][reloading-guide].

[reloading-guide]: /learn/hanami/v3.1/app/code-reloading
[guard-maintainers]: https://github.com/guard/guard/graphs/contributors

## Styled CLI output

The `hanami` CLI is part of your development loop too, so we've given it some love. Every command now has colourful, tidy output, and `hanami new` shows you every file, every step and what to do next.

<p>
  <img src="/blog/assets/2026-12-21-hanami-3-1-build-reload-repeat/hanami-new-light.webp" alt="The end of the output from hanami new: the last few files it created, a tick for each install step with how long it took, then “Your new Hanami app is ready!” and the commands to start your app" class="light-only">
  <img src="/blog/assets/2026-12-21-hanami-3-1-build-reload-repeat/hanami-new-dark.webp" alt="The end of the output from hanami new: the last few files it created, a tick for each install step with how long it took, then “Your new Hanami app is ready!” and the commands to start your app" class="dark-only">
</p>

Output stays plain when piped, and respects `NO_COLOR`. See [command output][cli-output-guide] for more.

All of this is built on [Dry CLI 2.0][dry-cli-guide], which brings styled output, spinners and clearer error messages to any Ruby CLI built with it. If you've written your own commands for the `hanami` CLI, check our [upgrade notes][upgrade-notes-cli] for the changes you need.

[cli-output-guide]: /learn/hanami/v3.1/cli-commands#command-output
[dry-cli-guide]: /learn/dry/dry-cli
[upgrade-notes-cli]: /learn/hanami/v3.1/upgrade-notes#update-your-custom-cli-commands

## JRuby support

For the first time since Hanami 1.3, Hanami runs on JRuby! JRuby brings real parallel threads and the whole Java ecosystem to Ruby, and now you can bring Hanami along too. It works across the framework, the CLI and your database setup. We now test Hanami and all our active Dry gems on JRuby, so you can count on this support from here on.

Run `hanami new` on JRuby and you'll get an app ready to go, using JDBC database drivers. See our [JRuby database guide][jruby-guide] for the database URLs we support.

Thank you to [Philip Arndt](https://github.com/parndt), [Paweł Świątkowski](https://github.com/katafrakt) and [Andrea Fomera](https://github.com/afomera) for making this happen, and to [Charles Nutter](https://github.com/headius) for showing us the way. If you're a JRuby user, we'd love to hear how you go!

[jruby-guide]: /learn/hanami/v3.1/database/configuration#jruby

## Lazy exposures and declared locals

View exposures are now lazy, so most views do less work with no changes from you. An exposure runs only when your template reads it, and if the template never reads it, it never runs at all.

If an exposure must run before rendering starts, such as one that raises a "not found" error, make it eager with `expose!`:

```ruby
expose!(:book) do |id:|
  book_repo.get!(id)
end
```

If you're upgrading, check our [upgrade notes][upgrade-notes-exposures] for exposures that might need this. Learn more in our [exposures guide][exposures-guide].

Your templates and partials can also now declare the locals they take, using a magic comment:

```erb
<%# locals: (title:, subtitle: nil) %>
<h1><%= title %></h1>
```

Hanami raises an error for a missing or unknown local, and fills in your defaults. This makes your partials self-documenting, and catches mistakes the moment they happen. It works with ERB, Haml and Slim.

Thank you to [Philip Arndt](https://github.com/parndt) for declared locals! Learn more in our [declaring locals guide][locals-guide].

[exposures-guide]: /learn/hanami/v3.1/views/input-and-exposures#when-exposures-run
[locals-guide]: /learn/hanami/v3.1/views/templates-and-partials#declaring-locals
[upgrade-notes-exposures]: /learn/hanami/v3.1/upgrade-notes#review-your-view-exposures

## Response streaming

Your actions can now stream their responses with `response.stream`, sending them in chunks rather than building everything in memory first:

```ruby
def handle(request, response)
  response.format = :csv

  response.stream do |out|
    out << "title,author\n"
    book_repo.all_by_title.each { |book| out << "#{book.title},#{book.author}\n" }
  end
end
```

`send_file` streams too, so it no longer reads the whole file into memory before responding. And if your code changes while a response is streaming, Hanami waits for the response to finish before it reloads.

If you're upgrading, check our [upgrade notes][upgrade-notes-bodies] for changes to response bodies. Learn more in our [streaming guide][streaming-guide].

[streaming-guide]: /learn/hanami/v3.1/actions/request-and-response#streaming-responses
[upgrade-notes-bodies]: /learn/hanami/v3.1/upgrade-notes#review-your-response-bodies

## Middleware and resource routes

We've redesigned how middleware works in your routes. When you call `use` inside a `scope`, `slice` or `resources` block, that middleware now belongs to the routes you define in that block. The router chooses the route first, then runs exactly the middleware that comes with it:

```ruby
scope "admin" do
  use AdminAuthentication

  get "/dashboard", to: "admin.dashboard" # Runs AdminAuthentication
end

get "/admin/login", to: "sessions.new" # Doesn't run AdminAuthentication
```

In Hanami 3.0, the middleware in this example would run ahead of routing, for every request whose path started with `/admin`. That includes `/admin/login`, even though that route sits outside the block. Now, because the middleware comes from the route itself, it always matches the route the router chooses.

You can also call `scope` without a path, to give a group of routes their own middleware without changing their paths or names:

```ruby
scope do
  use RateLimit

  post "/sign_in", to: "sessions.create"
end
```

Resource routes now support `member` and `collection` blocks, so you can add your own routes alongside the standard ones. These blocks can have their own middleware too:

```ruby
resources :books do
  member do
    post "/publish", to: "books.publish", as: :publish # POST /books/:id/publish
  end

  collection do
    get "/latest", to: "books.latest", as: :latest # GET /books/latest
  end
end
```

To see which middleware runs for which routes, run `hanami middleware`. We've also fixed a range of naming issues with resource routes, so your route names are now consistent across the board.

The middleware change is a breaking one, so if you use middleware in your routes, please check our [upgrade notes][upgrade-notes-middleware]. Learn more in our [router middleware][router-middleware-guide] and [resource routes][resource-routes-guide] guides.

[upgrade-notes-middleware]: /learn/hanami/v3.1/upgrade-notes#review-your-router-middleware
[router-middleware-guide]: /learn/hanami/v3.1/actions/rack-integration#router-middleware
[resource-routes-guide]: /learn/hanami/v3.1/routing#resource-routes

## Where your params come from

Once the router chooses a route, your action gets its params, which can come from three places: the request path, the request body and the query string. They're now always combined in the same order, wherever you read them. **Path params win, then the body, then the query string.**

When you need to know exactly where a param came from, you can now ask for each source on its own:

```ruby
# Route: patch "/books/:id"
# Request: PATCH /books/1?title=Old, with the JSON body {"title": "New"}
request.params[:title] # => "New"
request.params.path    # => {id: "1"}
request.params.query   # => {title: "Old"}
request.params.body    # => {title: "New"}
```

And if a request's body or query string can't be parsed, your actions now respond with a 400 Bad Request, rather than raising an error that becomes a 500.

If you're upgrading, check our [upgrade notes][upgrade-notes-params] for changes to how params are combined. Learn more in our [parameters guide][param-sources-guide].

[param-sources-guide]: /learn/hanami/v3.1/actions/parameters#parameter-sources
[upgrade-notes-params]: /learn/hanami/v3.1/upgrade-notes#review-params-that-come-from-more-than-one-source

## Faster routing

We keep working to make Hanami fast, and 3.1 handles more requests with less memory. On Jeremy Evans's [r10k](https://github.com/jeremyevans/r10k) benchmark, with 10,000 routes, it serves **17% more requests per second** than 3.0, while using **8% less memory**. Path and URL generation in the router is also **around 10x faster**, so pages with lots of links render faster too.

Thank you to [Philip Arndt](https://github.com/parndt) for his contributions to our performance work!

## Faster SQLite and more

SQLite apps get faster too. Every SQLite connection now gets a well-tuned set of pragmas, including WAL mode, `synchronous = normal` and memory-mapped I/O, with no extra work from you. (Thank you [Sean Collins](https://github.com/cllns)!)

There's plenty more for your database:

- Build your database URL from separate env vars like `DATABASE_HOST` and `DATABASE_NAME` instead of a single `DATABASE_URL`.
- Choose the name of your migrations table, handy when your database already has a `schema_migrations` table from another framework.
- Write your migrations in plain SQL, with `hanami generate migration --sql`.
- Use the `hanami db` commands with MariaDB.
- Skip the structure dump after a rollback, with `hanami db rollback --no-dump`.

Thank you to [Aaron Allen](https://github.com/aaronmallen), [Jane Sandberg](https://github.com/sandbergja), [Adam Lassek](https://github.com/alassek) and [Paweł Świątkowski](https://github.com/katafrakt) for these improvements!

Learn more in our [database configuration guide][db-guide].

[db-guide]: /learn/hanami/v3.1/database/configuration

## Security fixes and hardening

We've hardened Hanami across the board for 3.1:

- Our middleware and params redesigns remove whole classes of issues, the kinds behind several of our recent security fixes.
- `hanami dev` now listens on localhost only, so your dev server isn't reachable from other machines on your network. If you run it in Docker or a VM, set `HANAMI_HOST=0.0.0.0`.
- `link_to` no longer outputs an `href` for `javascript:` or `data:` URLs, and `form_for` raises an error for them.
- [Log filters](/learn/hanami/v3.1/logger/configuration#log-filters) now match any part of a key, ignoring case, so the defaults hide keys like `password_confirmation`, `client_secret` and `api_key`. For an exact match, use a regexp.
- Hanami Mailer rejects line breaks in headers, to prevent header injection, and filters your SMTP password when inspected. (Thank you [Trung Lê](https://github.com/runlevel5)!)

Hanami 3.1 also includes every security fix from our 3.0.x releases.

## And much more!

All up, Hanami 3.1 brings over 200 changes across our gems. Here are a few more highlights:

- Load your settings from [YAML files](/learn/hanami/v3.1/app/settings#yaml-settings-files): `config/settings/default.yml`, plus a file for each env, like `config/settings/production.yml`. Env vars still take precedence. (Thank you [Aaron Allen](https://github.com/aaronmallen)!)
- Messages from your contracts and action params are now [translated](/learn/hanami/v3.1/i18n#translating-validation-messages), following your slice's translations and current locale.
- [Partials are found](/learn/hanami/v3.1/views/templates-and-partials#how-partials-are-looked-up) closest first: `render "form"` from `books/edit.html.erb` now renders `books/_form.html.erb` before a shared `_form.html.erb`.
- Errors raised while auto-rendering views now go through your action's exception handling.
- `check_box` takes `multiple: true`, for choosing several values for one field, and date and time fields now format `Date` and `Time` values the way browsers expect.
- Hanami View now defers to Active Support's `html_safe` rather than replacing it, so you can use it inside Rails apps, alongside gems built for Rails.
- Action callbacks can be any object that responds to `#call`.
- `Router#routes` gives you all your routes at runtime, with public formatters for listing them.
- Slices work more consistently: links from their views now include the slice's mount path, and actions and views that inherit directly from `Hanami::Action` or `Hanami::View` now get your slice's config.
- `hanami new --skip-git` creates an app without a git repo.
- `hanami generate` no longer overwrites your existing spec and test files, unless you pass `--force`.
- Set `HANAMI_APP_PATH` to load your app class from a file other than `config/app.rb`.
- Hanami now checks that all its gems share the same version, so a mismatched gem can't cause confusing errors.

## Try it out

You're only a few commands away from a new Hanami 3.1 app:

```shell
$ gem install hanami
$ hanami new my_app
$ cd my_app
$ bin/hanami dev
$ open http://localhost:2300
```

We'd love to hear how you go! Come say hi in our [forum](https://discourse.hanakai.org) or our [chat](https://discord.gg/KFCxDmk3JQ).

## Upgrading from 3.0

Already on 3.0? Our [3.1 upgrade notes](/learn/hanami/v3.1/upgrade-notes) walk you through every step. A few changes to look out for in particular:

- Code reloading no longer uses Guard, so delete your `Guardfile`.
- View exposures are lazy. Use `expose!` for exposures that must run before rendering.
- Inside templates, `locals` is no longer a Hash, and existing `locals:` magic comments are now enforced.
- Middleware in your route blocks now runs only for the routes in that block, after routing.
- When a param is in both the request body and the query string, the body now wins.
- SQLite databases switch to WAL mode.
- The dev server listens on localhost only. If you run your app in Docker or a VM, set `HANAMI_HOST=0.0.0.0`.
- Validation messages are now translated, which needs dry-validation 1.12.
- Minitest apps: update your `test/support` files, so your feature tests get database cleaning.

## Thank you to our contributors!

Thank you to everyone who contributed to this release:

- [Aaron Allen](https://github.com/aaronmallen)
- [Adam Lassek](https://github.com/alassek)
- [Andrea Fomera](https://github.com/afomera)
- [anying](https://github.com/anyingiit) 🌱
- [graystack](https://github.com/thegraystack) 🌱
- [Gregory Brown](https://github.com/practicingdev) 🌱
- [hmaddocks](https://github.com/hmaddocks) 🌱
- [Jack Bracken](https://github.com/JackBracken) 🌱
- [Jane Sandberg](https://github.com/sandbergja)
- [Javier Olaechea](https://github.com/PuercoPop) 🌱
- [Maksim Romanov](https://github.com/maksim-romanov) 🌱
- [Marco Roth](https://github.com/marcoroth) 🌱
- [Max Wheeler](https://github.com/makenosound)
- [mddelk](https://github.com/mddelk) 🌱
- [O.T.](https://github.com/oleksify) 🌱
- [Paweł Świątkowski](https://github.com/katafrakt)
- [Philip Arndt](https://github.com/parndt)
- [R Gibim](https://github.com/Drowze)
- [Rafay Qayyum](https://github.com/rafayqayyum) 🌱
- [Sean Collins](https://github.com/cllns)
- [Tim Riley](https://github.com/timriley)
- [Trung Lê](https://github.com/runlevel5)
- [Varun Agarwal](https://github.com/varunswaika) 🌱
- [Yi Sangwon](https://github.com/yosangwon)
- [Ziggy the Hamster](https://github.com/ziggythehamster) 🌱

A special welcome to everyone making their 🌱 first contribution to Hanami in this release, and a warm welcome back to Trung, who first contributed to Hanami many years ago.

Want to join them? Come say hi in our [community](/community), and we'll help you find a place to start.

## Thank you to our sponsors!

Work like this only happens with the support of our [sponsors](/sponsor). Thank you for being with us, release after release!

Thank you to our business sponsors:

- **[Sidekiq](https://sidekiq.org)**, our Platinum sponsor.
- **[Brandon Weaver](https://github.com/baweaver)** and **[FastRuby.io](https://www.fastruby.io)**, our Gold sponsors.
- **[Honeybadger](https://www.honeybadger.io)**, **[AppSignal](https://www.appsignal.com)**, **[SerpApi](https://serpapi.com)** and **[thoughtbot](https://thoughtbot.com)**, our Silver sponsors.

And thank you to all the individuals supporting Hanakai through [GitHub Sponsors](https://github.com/sponsors/hanami) and [Open Collective](https://opencollective.com/hanami). It means so much to have you with us.

With 3.1, we hope each trip around the loop is a little better than the last, leaving you more time to grow your own ideas. There's certainly plenty more we want to grow in the year ahead. If you'd like to help, we'd love for you to [become a sponsor](/sponsor). :hanami:
