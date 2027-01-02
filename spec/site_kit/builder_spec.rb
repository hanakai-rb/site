# frozen_string_literal: true

require "json"
require "tmpdir"

RSpec.describe Site::SiteKit::Builder do
  subject(:builder) { Site::App["site_kit.builder"] }

  let(:assets_dir) { SPEC_ROOT.join("fixtures/site_kit/assets") }
  let(:app_root) { Site::App.root }

  let(:output_dir) { Pathname(Dir.mktmpdir).join("site-kit") }

  after { FileUtils.rm_rf(output_dir.dirname) }

  def build
    builder.call(output_dir:, assets_dir:)
  end

  def kit_files
    output_dir.glob("**/*").select(&:file?).map { |path| path.relative_path_from(output_dir).to_s }.sort
  end

  def read(path) = output_dir.join(path).read

  describe "manifest.json" do
    let(:manifest) { JSON.parse(read("manifest.json")) }

    before { build }

    it "has the kit format version" do
      expect(manifest).to include("format" => described_class::FORMAT_VERSION)
    end

    it "has only the keys in docs/site-kit.md, and nothing that changes between builds" do
      expect(manifest.keys).to eq %w[format tailwind_build_lines files]
    end

    it "lists every other file in the kit" do
      expect(manifest["files"]).to eq(kit_files - ["manifest.json"])
    end

    it "lists the Tailwind build lines that a consumer must replace" do
      expect(manifest["tailwind_build_lines"]).to eq(
        "css/tailwind.css" => ['@import "tailwindcss";', '@source "../../templates";']
      )
    end
  end

  # So that a push that does not change the kit gives the same files, and publishes nothing.
  it "writes the same bytes on a second build of the same sources" do
    build
    first = kit_files.to_h { [it, output_dir.join(it).binread] }

    build

    expect(kit_files.to_h { [it, output_dir.join(it).binread] }).to eq first
    expect(read("manifest.json")).to eq first.fetch("manifest.json")
  end

  it "writes the files in docs/site-kit.md" do
    build

    expect(kit_files).to include(
      "manifest.json", "header.html", "footer.html", "scripts.html", "projects.yml",
      "css/app.css", "css/tailwind.css", "css/theme.css",
      "js/app.js", "js/chunk-BBBB2222.js", "js/lazy-CCCC3333.js",
      "js/app-AAAA1111.js.map", "js/lazy-CCCC3333.js.map",
      "fonts/faire-sprig-sans/faire-sprigsans-regular.woff2", "fonts/maple-mono/maple-mono-nl-regular.woff2",
      "logos/hanakai.svg", "logos/hanami.svg", "logos/dry.svg", "logos/rom.svg",
      "logos/hanakai-animated.svg", "logos/hanami-animated.svg", "logos/dry-animated.svg", "logos/rom-animated.svg"
    )
  end

  it "replaces an earlier kit" do
    output_dir.mkpath
    output_dir.join("stale.html").write("old")

    build

    expect(kit_files).not_to include("stale.html")
  end

  describe "header.html" do
    subject(:header) { read("header.html") }

    before { build }

    it "is the site header" do
      expect(header).to start_with("<header")
      expect(header).to include("search-activate-button", "data-defo-theme-switcher")
    end

    it "has no announcement banner" do
      expect(header).not_to include("data-defo-dismissible-banner")
    end

    it "makes the Learn nav item active, and no other" do
      desktop_active = header.scan(/<a\s+class="[^"]*\bis-active\b[^"]*"\s+href="([^"]*)"/).flatten
      mobile_active = header.scan(/<a\s+class="[^"]*\bbg-primary\b[^"]*"\s+href="([^"]*)"/).flatten

      expect(desktop_active).to eq ["/learn"]
      expect(mobile_active).to eq ["/learn"]
    end

    it "uses root-relative links" do
      expect(header.scan(/href="([^"]*)"/).flatten).to all(start_with("/"))
    end

    it "has ids that are unique across header.html and footer.html, which go on one page" do
      ids = (header + read("footer.html")).scan(/\bid="([^"]*)"/).flatten

      expect(ids).not_to be_empty
      expect(ids.uniq).to eq ids
    end

    it "ends with the script that replaces the wordmark templates" do
      expect(header).to end_with("</script>\n")
      expect(header).to include('document.querySelectorAll("[data-defo-replace-with-template]")')
    end
  end

  describe "footer.html" do
    subject(:footer) { read("footer.html") }

    before { build }

    it "is the site footer, with root-relative links to the site" do
      expect(footer).to start_with("<footer")
      expect(footer).to include('href="/learn"', 'href="/blog"')
    end

    it "ends with the search modal, so the header's search buttons open a search of the site" do
      modal = footer[footer.index("</footer>")..]

      expect(modal).to include("data-defo-pagefind-search", "data-pagefind-ui-owned")
      expect(modal).to include(".search-activate-button")
    end
  end

  describe "scripts.html" do
    it "has the theme script for the page head" do
      build

      expect(read("scripts.html")).to include('localStorage.getItem("hk-color-scheme")')
    end
  end

  describe "logos" do
    it "renders each static logo as a standalone SVG" do
      build

      %w[hanakai hanami dry rom].each do |name|
        svg = read("logos/#{name}.svg")

        expect(svg).to start_with("<svg")
        expect(svg).to include('xmlns="http://www.w3.org/2000/svg"')
        expect(svg).not_to include("data-defo")
      end
    end

    it "renders each animated logo as an SVG that plays from the heading around it" do
      build

      %w[hanakai hanami dry rom].each do |name|
        svg = read("logos/#{name}-animated.svg")

        expect(svg).to start_with("<svg")
        expect(svg).to include('class="anim-logo ')
        expect(svg).to include('data-defo-anim-logo-tap="{&quot;triggerSelector&quot;:&quot;.hk-project-heading&quot;}"')
      end
    end
  end

  describe "copied files" do
    before { build }

    it "copies the CSS sources unchanged" do
      app_root.join("app/assets/css").glob("*.css").each do |source|
        expect(read("css/#{source.basename}")).to eq source.read
      end
    end

    it "copies the project list unchanged" do
      expect(read("projects.yml")).to eq app_root.join("content/projects.yml").read
    end

    it "copies the JS entry point unchanged as app.js" do
      expect(read("js/app.js")).to eq assets_dir.join("app-AAAA1111.js").read
    end

    it "copies the source maps under the names that the JS files' comments give them" do
      expect(read("js/app.js")).to include("//# sourceMappingURL=app-AAAA1111.js.map")
      expect(read("js/app-AAAA1111.js.map")).to eq assets_dir.join("app-AAAA1111.js.map").read
      expect(read("js/lazy-CCCC3333.js.map")).to eq assets_dir.join("lazy-CCCC3333.js.map").read
    end
  end
end
