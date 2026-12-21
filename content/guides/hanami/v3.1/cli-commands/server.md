---
title: Server
---

## hanami server

Launches Hanami's development server for developing against your application locally.

```shell
$ bundle exec hanami server

Puma starting in single mode...
* Puma version: 8.2.0 ("Windows 96")
* Ruby version: ruby 4.0.10 (2026-11-19 revision a704b7cd95) +PRISM [arm64-darwin25]
*  Min threads: 5
*  Max threads: 5
*  Environment: development
*          PID: 9584
* Listening on http://127.0.0.1:2300
* Listening on http://[::1]:2300
Use Ctrl-C to stop
```

**This server is for local development only**. In production, use the following to start your application serving web requests with Puma:

```shell
$ bundle exec puma -C config/puma.rb
```

<!-- TODO: Confirm how debuggers interact with reloading and document any gotchas here. -->

### Code reloading

In development, the server reloads your app whenever you change its code. The reload happens in place on the next request, so the server keeps running and you don't need to restart it after each change.

This feature is provided by the hanami-reloader gem. See the [code reloading guide](//guide/app/code-reloading) for more detail.

To disable code reloading, start the server with the `--no-code-reloading` option:

```shell
$ bundle exec hanami server --no-code-reloading
```

If you want to disable code reloading permanently, remove the gem from your app's `Gemfile`.

### Choosing a host

In development, the server listens on `localhost` only, so other machines on your network can't reach your app. If you run your app in Docker, a devcontainer or a VM, listen on all interfaces instead, so your browser on the host machine can reach it. Use the `--host` option:

```shell
$ bundle exec hanami server --host 0.0.0.0
```

Or set the `HANAMI_HOST` env var, such as in your container's environment or your `.env.development`. The `--host` option takes precedence over `HANAMI_HOST`.

The development error page is shown only to requests from your own machine. To see it from your browser on the host machine, also allow the browser's address. See [Showing the error page in Docker or a VM](//guide/app/error-pages#showing-the-error-page-in-docker-or-a-vm).

To choose a port, use the `--port` option or the `HANAMI_PORT` env var. The server ignores any port or bind settings in your `config/puma.rb`.
