# frozen_string_literal: true

# The layout's parts can be rendered with other options (such as the header without its banner).
# These specs make sure that the site's own pages still get the full layout.
RSpec.describe "app layout", type: :request do
  subject(:body) { get("/").body }

  it "shows the announcement banner in the header" do
    expect(body).to include("data-defo-dismissible-banner")
  end

  it "has the theme script in the head, and the wordmark template script after the footer" do
    head = body[%r{<head>.*</head>}m]
    after_footer = body.split("</footer>").last

    expect(head).to include('localStorage.getItem("hk-color-scheme")')
    expect(after_footer).to include('document.querySelectorAll("[data-defo-replace-with-template]")')
  end

  describe "wiggle line ids" do
    # The blog index renders the wiggle partial in the header and several times in the page.
    def wiggle_ids(page_body) = page_body.scan(/id="(wiggle-[^"]*)"/).flatten

    it "are unique on a page, and each is used by its own fill" do
      ids = wiggle_ids(get("/blog").body)

      expect(ids.length).to be > 2
      expect(ids.uniq).to eq ids
      expect(get("/blog").body.scan(/fill="url\(#(wiggle-[^)]*)\)"/).flatten).to eq ids
    end

    it "are the same on each render of a page" do
      expect(wiggle_ids(get("/blog").body)).to eq wiggle_ids(get("/blog").body)
    end
  end
end
