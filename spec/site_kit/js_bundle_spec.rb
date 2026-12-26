# frozen_string_literal: true

RSpec.describe Site::SiteKit::JsBundle do
  let(:assets_dir) { SPEC_ROOT.join("fixtures/site_kit/assets") }

  # The fixture entry point imports chunk-BBBB2222.js and lazy-loads lazy-CCCC3333.js. Nothing
  # imports chunk-STALE999.js. The entry point and lazy-CCCC3333.js end with comments that name
  # their source maps. chunk-BBBB2222.js has no such comment.
  it "gives the entry point the name app.js, with the chunks that it imports and their source maps" do
    expect(described_class.new(assets_dir).files).to eq(
      "app.js" => assets_dir.join("app-AAAA1111.js"),
      "chunk-BBBB2222.js" => assets_dir.join("chunk-BBBB2222.js"),
      "lazy-CCCC3333.js" => assets_dir.join("lazy-CCCC3333.js"),
      "app-AAAA1111.js.map" => assets_dir.join("app-AAAA1111.js.map"),
      "lazy-CCCC3333.js.map" => assets_dir.join("lazy-CCCC3333.js.map")
    )
  end
end
