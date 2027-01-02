# frozen_string_literal: true

require "etc"
require "fileutils"
require "json"
require "parklife"

module Site
  # Builds the static pages of the site. This does the same job as `parklife build`, but it renders
  # the pages in several worker processes at the same time.
  #
  # The crawler reads the Parkfile for its settings and its first routes. It asks a worker to render
  # each route. The worker writes the page into the build directory, and sends back the links it
  # found in the page. The crawler then gives each new link to the next free worker. The build is
  # complete when no routes are waiting and no workers are busy.
  #
  # Start the crawler before the app boots. The app keeps its content in an in-memory SQLite
  # database, and a forked process cannot use its parent's database connection. So the crawler
  # forks the workers first, and then each process boots the app when it loads the Parkfile.
  class ParallelCrawler
    def initialize(parkfile:, worker_count: Etc.nprocessors, reporter: $stdout)
      @parkfile = parkfile
      @worker_count = worker_count
      @reporter = reporter
    end

    def call
      workers = Array.new(@worker_count) { Worker.new(@parkfile) }

      config, routes = load_parkfile(@parkfile)
      empty_build_dir(config.build_dir)

      crawl(workers, config, routes)
    ensure
      # A worker stops when every copy of the write end of its pipe is closed. Each worker holds
      # copies for the workers that were forked before it. So close all of the pipes first, and
      # then wait for the workers.
      workers&.each(&:close)
      workers&.each(&:wait)
    end

    private

    def load_parkfile(path)
      application = Parklife.application
      application.load_Parkfile(path)

      [application.config, application.routes.to_a]
    end

    def empty_build_dir(dir)
      if dir.exist?
        FileUtils.rm_rf(dir.children)
      else
        dir.mkpath
      end
    end

    def crawl(workers, config, routes)
      queue = RouteQueue.new
      routes.each { queue.push(it) }

      idle = workers.dup
      busy = {}

      loop do
        while idle.any? && (route = queue.shift)
          worker = idle.pop
          worker.request(route)
          busy[worker.reader] = [worker, route]
        end

        break if busy.empty?

        ready, = IO.select(busy.keys)

        ready.each do |reader|
          worker, route = busy.delete(reader)

          links = check_result(worker.result, route, config)
          links.each { queue.push(Parklife::Route.new(it, crawl: true)) }

          idle << worker
        end
      end

      @reporter.puts
    end

    # Returns the links found in the page. Follows the same rules for each response status as
    # Parklife's own crawler.
    def check_result(result, route, config)
      case result.fetch("status")
      when 200
        @reporter.print "."
        result.fetch("links")
      when 301, 302
        from = config.base.dup.tap { it.path = route.path }
        raise Parklife::HTTPRedirectError.new(result["status"], from, result["location"])
      when 404
        case config.on_404
        when :skip then []
        when :warn
          warn Parklife::HTTPError.new(404, route.path).message
          []
        else
          raise Parklife::HTTPError.new(404, route.path)
        end
      else
        raise Parklife::HTTPError.new(result["status"], route.path)
      end
    end

    # The routes that wait for a worker. The queue takes each route once.
    #
    # A route with `crawl: false` is a page to build without following its links. The queue takes
    # the same path again with `crawl: true`, so that its links are followed too.
    class RouteQueue
      def initialize
        @routes = []
        @seen = Set.new
      end

      def push(route)
        return if @seen.include?(route)
        return if !route.crawl && @seen.include?(Parklife::Route.new(route.path, crawl: true))

        @seen << route
        @routes << route
      end

      def shift = @routes.shift
    end

    # A forked process that renders one page at a time.
    #
    # The crawler and the worker talk over two pipes. Each message is one line of JSON. The crawler
    # sends a route, and the worker replies with the response status and the links in the page.
    class Worker
      # The IO to wait on (with IO.select) for the worker's next result.
      attr_reader :reader

      def initialize(parkfile)
        child_reader, @writer = IO.pipe
        @reader, child_writer = IO.pipe

        @pid = fork do
          @writer.close
          @reader.close

          run(parkfile, child_reader, child_writer)
        end

        child_reader.close
        child_writer.close
      end

      def request(route)
        @writer.puts JSON.generate(path: route.path, crawl: route.crawl)
      end

      def result
        line = @reader.gets
        raise "A page build worker stopped early. See its error above." unless line

        JSON.parse(line)
      end

      # Tells the worker that there are no more routes.
      def close
        @writer.close
      end

      def wait
        Process.wait(@pid)
      end

      private

      # Runs in the forked process until the crawler closes its end of the pipe.
      def run(parkfile, input, output)
        application = Parklife.application
        application.load_Parkfile(parkfile)

        config = application.config
        browser = Parklife::Browser.new(config.app, config.base)
        build = Parklife::Build.new(config.build_dir, nested_index: config.nested_index)

        while (line = input.gets)
          route = JSON.parse(line).then { Parklife::Route.new(it["path"], crawl: it["crawl"]) }
          response = browser.get(route.path)

          build.add(route, response) if response.status == 200

          output.puts JSON.generate(
            status: response.status,
            location: response.headers["location"],
            links: (response.status == 200 && route.crawl) ? links_in(response.body, config) : []
          )
        end

        # Skip the `at_exit` hooks that the process inherited from the crawler's process.
        exit!(0)
      rescue Exception => exception # rubocop:disable Lint/RescueException
        warn exception.full_message
        exit!(1)
      end

      def links_in(html, config)
        links = Set.new

        Parklife::Utils.scan_for_links(html) do |path|
          # Links include the base path that the site is served from, but routes do not.
          links << path.delete_prefix(config.base.path)
        end

        links.to_a
      end
    end
  end
end
