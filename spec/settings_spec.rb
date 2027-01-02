# frozen_string_literal: true

RSpec.describe Site::Settings do
  describe "api_docs_origin" do
    subject(:setting) { described_class.settings[:api_docs_origin] }

    it "defaults to the API docs site on Netlify" do
      expect(setting.default).to eq "https://hanakai-api.netlify.app"
    end

    it "accepts an https:// origin" do
      expect(setting.constructor.call("https://api-docs.example")).to eq "https://api-docs.example"
    end

    it "rejects a value that is not an https:// origin with no path" do
      ["", "http://api-docs.example", "https://api-docs.example/", "https://api-docs.example/api"].each do |origin|
        expect { setting.constructor.call(origin) }.to raise_error(Dry::Types::ConstraintError), origin.inspect
      end
    end
  end
end
