# frozen_string_literal: true

RSpec.describe Site::Content::GenerateRedirects do
  subject(:redirects) { described_class.new(settings:).call.lines(chomp: true) }

  let(:settings) { double(:settings, api_docs_origin: "https://api-docs.example") }

  it "proxies /api, and every path under it, to the same path on the API docs site, first" do
    expect(redirects.first(2)).to eq [
      "/api https://api-docs.example/api 200",
      "/api/* https://api-docs.example/api/:splat 200"
    ]
  end

  it "has no other rule under /api" do
    expect(redirects.drop(2)).to all(satisfy { |rule| !rule.start_with?("/api") })
  end

  it "keeps the guide redirects" do
    expect(redirects).to include(a_string_starting_with("/learn/hanami/"))
  end
end
