---
title: Extensions
---

Dry Struct provides two extensions.

## super_diff

With [super_diff](https://github.com/splitwise/super_diff) extension you can get nicer diffs in failed expectations in RSpec.

```
expected: #<User name="Jane" age=22>
got: #<User name="Jane" age=21>

#<User {
      name: "Jane",
  -   age: 22
  +   age: 21
}>
```

To use it, make sure you have `super_diff` in your Gemfile and enable the extension in your `spec_helper.rb`:

```ruby
# Gemfile
gem 'super_diff', group: :test

# spec_helper.rb
Dry::Struct.load_extensions(:super_diff)
```

## pretty_print

The `pretty_print` extension makes `pp` print structs over multiple lines when they don't fit on one line:

```
#<User
 name="Jane Doe",
 email="jane@example.com",
 age=21,
 address="221B Baker Street, London">
```

```ruby
Dry::Struct.load_extensions(:pretty_print)
```
