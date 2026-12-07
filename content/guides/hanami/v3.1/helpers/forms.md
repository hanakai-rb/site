---
title: Forms
---

`form_for` builds an HTML form. It gives you a form builder for adding fields, and fills those fields with values from the current request and your view.

```erb
<%= form_for :book, routes.path(:books) do |f| %>
  <%= f.label "title" %>
  <%= f.text_field "title" %>

  <%= f.submit "Create" %>
<% end %>
```

This renders:

<!-- prettier-ignore -->
```html
<form action="/books" accept-charset="utf-8" method="POST">
  <input type="hidden" name="_csrf_token" value="…">
  <label for="book-title">Title</label>
  <input type="text" name="book[title]" id="book-title" value="">

  <button type="submit">Create</button>
</form>
```

## Building a form

`form_for` takes an optional base name, then the URL for the form's action. The base name goes at the start of every field name in the form.

Field names can use dots for nesting. Each part of the name becomes a level of nested params, and the field's id joins the parts with dashes:

```erb
<%= form_for :book, routes.path(:books) do |f| %>
  <%= f.text_field "author.name" %>
<% end %>
```

<!-- prettier-ignore -->
```html
<input type="text" name="book[author][name]" id="book-author-name" value="">
```

If you leave out the base name, include the full path in each field name instead:

```erb
<%= form_for routes.path(:books) do |f| %>
  <%= f.text_field "book.title" %>
<% end %>
```

<!-- prettier-ignore -->
```html
<input type="text" name="book[title]" id="book-title" value="">
```

Give any other keyword arguments to set HTML attributes on the `<form>` tag:

```erb
<%= form_for :book, routes.path(:books), class: "book-form" do |f| %>
```

<!-- prettier-ignore -->
```html
<form action="/books" class="book-form" accept-charset="utf-8" method="POST">
```

## HTTP methods

Forms use POST by default. Pass `method:` to choose another:

```erb
<%= form_for routes.path(:books), method: :get do |f| %>
  <%= f.search_field "q" %>
<% end %>
```

<!-- prettier-ignore -->
```html
<form action="/books" method="GET" accept-charset="utf-8">
  <input type="search" name="q" id="q" value="">
</form>
```

Browsers can only send GET and POST from a form. For PATCH, PUT and DELETE, the form uses POST and adds a hidden `_method` field. Hanami then routes the request using the method in that field:

```erb
<%= form_for :book, routes.path(:book, id: book.id), method: :patch do |f| %>
```

<!-- prettier-ignore -->
```html
<form action="/books/1" method="POST" accept-charset="utf-8">
  <input type="hidden" name="_method" value="PATCH">
  <input type="hidden" name="_csrf_token" value="…">
```

This makes a delete button a small form of its own:

```erb
<%= form_for routes.path(:book, id: book.id), method: :delete do |f| %>
  <%= f.submit "Delete" %>
<% end %>
```

Hanami reads the `_method` field using the `Rack::MethodOverride` middleware. This is on by default. If you don't want it, turn it off with `config.actions.method_override = false`.

## CSRF protection

When your app has [sessions](//guide/actions/sessions) turned on, Hanami adds a hidden `_csrf_token` field to every form that can change data (that is, every form that doesn't use GET). Your actions check this token, which protects your app from cross-site request forgery.

If you send requests from JavaScript, they don't include the hidden token field, so your actions reject them. To make the token available to your JavaScript, add `csrf_meta_tags` to your layout's `<head>`:

```erb
<%= csrf_meta_tags %>
```

<!-- prettier-ignore -->
```html
<meta name="csrf-param" content="_csrf_token">
<meta name="csrf-token" content="…">
```

Your JavaScript can then read the token from these tags and send it in an `X-CSRF-Token` header.

See [CSRF protection](//guide/actions/sessions#csrf-protection) for more about how your actions check the token.

## Field values

The form builder fills in each field's value for you. It looks first in the request params, then in your view's values.

### Values from your view

In a template, the form builder reads values from the template's locals, which include your view's [exposures](//guide/views/input-and-exposures). Name the form's base name after an exposure, and each field reads from that exposure.

For example, given this view:

```ruby
# app/views/books/edit.rb

module Bookshelf
  module Views
    module Books
      class Edit < Bookshelf::View
        include Deps["repos.book_repo"]

        expose :book do |id:|
          book_repo.get(id)
        end
      end
    end
  end
end
```

The `title` field reads `book.title`:

```erb
<%= form_for :book, routes.path(:book, id: book.id), method: :patch do |f| %>
  <%= f.text_field "title" %>
<% end %>
```

<!-- prettier-ignore -->
```html
<input type="text" name="book[title]" id="book-title" value="Practical Object-Oriented Design in Ruby">
```

Values can be hashes, arrays, or any object with a method matching the field name. For a nested name like `"author.name"`, the form reads `book.author.name`.

### Values from the request

Params from the current request come before your view's values. This is useful when a form submission fails validation, and you render the form again: the form shows what the user entered, not the earlier saved values.

For example, this create action renders the `new` view again if the params are invalid:

```ruby
# app/actions/books/create.rb

module Bookshelf
  module Actions
    module Books
      class Create < Bookshelf::Action
        include Deps["repos.book_repo"]

        params do
          required(:book).hash do
            required(:title).filled(:string)
            required(:author).filled(:string)
          end
        end

        def handle(request, response)
          if request.params.valid?
            book = book_repo.create(request.params[:book])
            response.redirect_to routes.path(:book, id: book.id)
          end

          # Otherwise, renders the "new" view again
        end
      end
    end
  end
end
```

Then the form keeps the user's input, and you can show the [validation errors](//guide/actions/parameters#parameter-validation) from `request.params.errors`:

```erb
<%= form_for :book, routes.path(:books) do |f| %>
  <%= f.label "title" %>
  <%= f.text_field "title" %>

  <% if (errors = request.params.errors.dig(:book, :title)) %>
    <p><%= errors.join(", ") %></p>
  <% end %>
<% end %>
```

If your action declares params, the form gets only those params. If you leave a field out of your params block, the form won't fill it in after a failed submission.

### Choosing values yourself

To set one field's value, pass `value:`. This comes before both the params and your view's values:

```erb
<%= f.text_field "title", value: "Untitled" %>
```

To give the whole form different values, pass `values:` to `form_for`. Use the same shape as the field names:

```erb
<%= form_for :book, routes.path(:books), values: {book: {title: "Untitled"}} do |f| %>
```

To make a form ignore the request params, pass `params: {}`. This helps when a page has more than one form with the same base name, so input from one form doesn't show up in the others:

```erb
<%= form_for :book, routes.path(:books), params: {} do |f| %>
```

### Fields that don't show values

For safety, two field helpers don't always show their values:

- `password_field` never shows a value, so a password doesn't get sent back to the browser.
- `url_field` removes any URL that doesn't start with `http:`, `https:` or `mailto:`. This stops a value like `javascript:…` from getting into your page.

## Labels

`label` makes a label for the field with the given name. Its text comes from the last part of the name:

```erb
<%= f.label "published_at" %>
```

<!-- prettier-ignore -->
```html
<label for="book-published-at">Published at</label>
```

To set your own text, pass the field name as `for:`:

```erb
<%= f.label "Publication date", for: "published_at" %>
```

Or give a block:

```erb
<%= f.label for: "subtitle" do %>
  Subtitle <small>(optional)</small>
<% end %>
```

## Input fields

These methods each make an `<input>` tag of a given type:

| Method                 | Input type       |
| ---------------------- | ---------------- |
| `text_field`           | `text`           |
| `email_field`          | `email`          |
| `url_field`            | `url`            |
| `tel_field`            | `tel`            |
| `search_field`         | `search`         |
| `password_field`       | `password`       |
| `number_field`         | `number`         |
| `range_field`          | `range`          |
| `color_field`          | `color`          |
| `date_field`           | `date`           |
| `time_field`           | `time`           |
| `datetime_local_field` | `datetime-local` |
| `month_field`          | `month`          |
| `week_field`           | `week`           |
| `hidden_field`         | `hidden`         |

Each takes a field name, then any HTML attributes:

```erb
<%= f.number_field "pages", min: 1, class: "short" %>
```

<!-- prettier-ignore -->
```html
<input type="number" name="book[pages]" id="book-pages" value="" min="1" class="short">
```

You can pass HTML attributes to every field method in the same way.

Date and time fields format `Date` and `Time` values in the way browsers expect. For example, if `book.published_at` is 10am on 1 January 2024:

```erb
<%= f.datetime_local_field "published_at" %>
```

<!-- prettier-ignore -->
```html
<input type="datetime-local" name="book[published_at]" id="book-published-at" value="2024-01-01T10:00">
```

A `datetime-local` field has no time zone, so it shows the time in the value's own time zone.

## Text areas

`text_area` makes a `<textarea>`:

```erb
<%= f.text_area "summary", rows: 5 %>
```

<!-- prettier-ignore -->
```html
<textarea name="book[summary]" id="book-summary" rows="5"></textarea>
```

To set its content, pass a string after the name:

```erb
<%= f.text_area "summary", "No summary yet", rows: 5 %>
```

## Check boxes

`check_box` makes a check box, with a hidden field before it:

```erb
<%= f.check_box "published" %>
```

<!-- prettier-ignore -->
```html
<input type="hidden" name="book[published]" value="0">
<input type="checkbox" name="book[published]" id="book-published" value="1">
```

Browsers don't send anything for an unchecked check box. The hidden field makes sure your action still gets a value: `"0"` if the box is unchecked, or `"1"` if it is checked.

To use different values, pass `checked_value:` and `unchecked_value:`:

```erb
<%= f.check_box "published", checked_value: "yes", unchecked_value: "no" %>
```

The check box is checked when the field's value matches its checked value, or when the value is `true`.

### Check boxes for a list of values

To let users choose several values for one field, pass `multiple: true` and give each check box its own `value:`. The field name gets a `[]` at the end, so your action receives an array. Each check box's id ends with its value, so you can give each one a label:

```erb
<%= f.check_box "languages", value: "en", multiple: true %>
<%= f.label "English", for: "languages.en" %>

<%= f.check_box "languages", value: "fr", multiple: true %>
<%= f.label "French", for: "languages.fr" %>
```

If the field's value is `["en"]`, this renders:

<!-- prettier-ignore -->
```html
<input type="checkbox" name="book[languages][]" id="book-languages-en" value="en" checked="checked">
<label for="book-languages-en">English</label>

<input type="checkbox" name="book[languages][]" id="book-languages-fr" value="fr">
<label for="book-languages-fr">French</label>
```

These check boxes have no hidden field. If the user checks no boxes, the browser sends nothing for this field. This means that a user can't clear a saved list, but also that your app never clears a list by accident.

### Letting users clear a list

To let users clear a list, add a hidden field with an empty value before the check boxes:

```erb
<%= f.hidden_field "languages", name: "book[languages][]", value: "", id: nil %>
<%= f.check_box "languages", value: "en", multiple: true %>
<%= f.check_box "languages", value: "fr", multiple: true %>
```

The form then always sends the list, with an extra `""`. To remove it, add a custom type to your app's types:

```ruby
# lib/bookshelf/types.rb

require "dry/types"

module Bookshelf
  Types = Dry.Types(default: :strict)

  module Types
    def self.CheckBoxList(type = Params::String)
      Params::Array.of(type).constructor { |value| value.is_a?(::Array) ? value - [""] : value }
    end
  end
end
```

Then use it in your action's params:

```ruby
params do
  required(:book).hash do
    optional(:languages).value(Types.CheckBoxList)
    optional(:author_ids).value(Types.CheckBoxList(Types::Params::Integer))
  end
end
```

With no boxes checked, your action receives `languages: []`. If a request doesn't include the hidden field, such as from a different form, `languages` is left out, so your app leaves the saved list alone.

## Radio buttons

`radio_button` takes a field name and the button's value. The button is checked when the field's value matches:

```erb
<%= f.radio_button "format", "hardcover" %>
<%= f.radio_button "format", "paperback" %>
```

<!-- prettier-ignore -->
```html
<input type="radio" name="book[format]" id="book-format-hardcover" value="hardcover" checked="checked">
<input type="radio" name="book[format]" id="book-format-paperback" value="paperback">
```

Each radio button's id ends with its value, so that each one is different. To give a radio button a label, add its value to the field name in `for:`:

```erb
<%= f.radio_button "format", "hardcover" %>
<%= f.label "Hardcover", for: "format.hardcover" %>
```

Or put the radio button inside its label, which needs no id:

```erb
<label><%= f.radio_button "format", "hardcover" %> Hardcover</label>
```

## Select boxes

`select` makes a `<select>` with an `<option>` for each of the given values. Give the values as a hash of text to value:

```erb
<%= f.select "format", {"Hardcover" => "hardcover", "Paperback" => "paperback"} %>
```

<!-- prettier-ignore -->
```html
<select name="book[format]" id="book-format">
  <option value="hardcover">Hardcover</option>
  <option value="paperback">Paperback</option>
</select>
```

The option matching the field's value is selected.

If you need the same text or value more than once, give an array of pairs instead:

```erb
<%= f.select "country", [["Australia", "au"], ["---", ""], ["Australia", "au"], ["Italy", "it"]] %>
```

Use the `options:` hash to add a prompt as the first option, or to choose the selected option yourself:

```erb
<%= f.select "format", formats, options: {prompt: "Choose a format", selected: "paperback"} %>
```

<!-- prettier-ignore -->
```html
<select name="book[format]" id="book-format">
  <option>Choose a format</option>
  <option value="hardcover">Hardcover</option>
  <option value="paperback" selected="selected">Paperback</option>
</select>
```

To let users choose more than one option, pass `multiple: true`. The field name gets a `[]` at the end, so your action receives an array:

```erb
<%= f.select "formats", formats, multiple: true %>
```

<!-- prettier-ignore -->
```html
<select name="book[formats][]" id="book-formats" multiple="multiple">
```

For a multiple select, the field's value should be an array. Each option in the array is selected.

## Data lists

`datalist` makes a text field that suggests values as the user types. Give it a field name, the suggested values, and an id for the list:

```erb
<%= f.datalist "genre", ["Fantasy", "Mystery", "Poetry"], "genres" %>
```

<!-- prettier-ignore -->
```html
<input type="text" name="book[genre]" id="book-genre" value="" list="genres">
<datalist id="genres">
  <option value="Fantasy"></option>
  <option value="Mystery"></option>
  <option value="Poetry"></option>
</datalist>
```

To show a label with each suggestion, give a hash of value to label. This is the opposite order from `select`:

```erb
<%= f.datalist "country", {"au" => "Australia", "it" => "Italy"}, "countries" %>
```

<!-- prettier-ignore -->
```html
<input type="text" name="book[country]" id="book-country" value="" list="countries">
<datalist id="countries">
  <option value="au">Australia</option>
  <option value="it">Italy</option>
</datalist>
```

Pass HTML attributes for the `<datalist>` tag as `datalist:`, and for each `<option>` tag as `options:`.

## File uploads

`file_field` makes a file input. It also sets `enctype="multipart/form-data"` on the form, which browsers need to upload files.

```erb
<%= f.file_field "cover", accept: ["image/png", "image/jpeg"] %>
```

<!-- prettier-ignore -->
```html
<input type="file" name="book[cover]" id="book-cover" accept="image/png,image/jpeg">
```

Pass `multiple: true` to let users choose more than one file.

## Buttons

`submit` makes a submit button:

```erb
<%= f.submit "Save" %>
```

<!-- prettier-ignore -->
```html
<button type="submit">Save</button>
```

For content with HTML, give a block:

```erb
<%= f.submit class: "primary" do %>
  <strong>Save</strong> book
<% end %>
```

`button` makes a `<button>` with no type. Pass `type:` to choose one, such as `type: :reset`.

`image_button` makes an image that submits the form:

```erb
<%= f.image_button asset_url("save.png"), alt: "Save" %>
```

If the image URL has a scheme, it must be `http:` or `https:`. Otherwise the image has no `src`.

## Fieldsets

`fieldset` makes a `<fieldset>` around the content of its block. Use `tag.legend` for its title:

```erb
<%= f.fieldset do %>
  <%= tag.legend "Author" %>
  <%= f.label "author.name" %>
  <%= f.text_field "author.name" %>
<% end %>
```

## Other inputs

`input` makes an `<input>` tag from only the attributes you give it. It doesn't add a name, id or value for you:

```erb
<%= f.input type: :reset, value: "Clear" %>
```

<!-- prettier-ignore -->
```html
<input type="reset" value="Clear">
```

## Nested fields

To add fields for a nested value, you can use a dotted name, such as `"author.name"`. If you have several fields for one nested value, `fields_for` adds the base name for you:

```erb
<%= form_for :book, routes.path(:books) do |f| %>
  <% f.fields_for "author" do |fa| %>
    <%= fa.label "name" %>
    <%= fa.text_field "name" %>
  <% end %>
<% end %>
```

<!-- prettier-ignore -->
```html
<label for="book-author-name">Name</label>
<input type="text" name="book[author][name]" id="book-author-name" value="">
```

Notice that the `fields_for` line uses `<%`, not `<%=`. The fields inside the block are still rendered.

### Fields for a collection

`fields_for_collection` runs its block once for each item in an array value. The block gets a builder for that item's fields, the item's index, and the item itself:

```erb
<% f.fields_for_collection "chapters" do |fc, index, chapter| %>
  <%= fc.label "Chapter #{index + 1}", for: "title" %>
  <%= fc.text_field "title" %>
<% end %>
```

If `book.chapters` has two chapters, this renders:

<!-- prettier-ignore -->
```html
<label for="book-chapters-0-title">Chapter 1</label>
<input type="text" name="book[chapters][][title]" id="book-chapters-0-title" value="Beginnings">

<label for="book-chapters-1-title">Chapter 2</label>
<input type="text" name="book[chapters][][title]" id="book-chapters-1-title" value="Endings">
```

Your action receives the chapters as an array of hashes.

## Forms in parts and scopes

You can use `form_for` in [scopes](//guide/views/scopes) in the same way as in templates. The form's values are the scope's locals.

In [parts](//guide/views/parts), use `form_for` through the `helpers` object. The form's values come from the part itself, using the part's name. So in a part for a `book` exposure, give the form a base name of `:book`:

```ruby
# app/views/parts/book.rb

module Bookshelf
  module Views
    module Parts
      class Book < Bookshelf::Views::Part
        def title_form
          helpers.form_for(:book, context.routes.path(:book, id:), method: :patch) do |f|
            f.text_field("title") + f.submit("Save")
          end
        end
      end
    end
  end
end
```
