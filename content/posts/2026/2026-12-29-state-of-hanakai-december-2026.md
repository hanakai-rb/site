---
title: State of Hanakai, December 2026
date: 2026-12-29 10:10:00 UTC
author: Tim Riley
org: hanakai
excerpt: >
  Everything we did in 2026, and our plans for 2027. Now covering all of Hanakai!
---

As we reach the end of 2026, I'm happy to bring you another **State of Hanakai** report! This is our third of these yearly updates (see [2025](/blog/2025/12/22/state-of-hanami-december-2025) and [2024](/blog/2024/12/10/state-of-hanami-december-2024)), and for the first time, we're covering the full Hanakai ecosystem.

## We launched Hanakai

**Our biggest news of 2026 was the [launch of Hanakai](/blog/2026/05/01/welcome-to-hanakai).** We brought Hanami, Dry and Rom together under one name, with one team of maintainers and one shared community.

This launch gave you the very website you're looking at now, along with our new brand. Our projects have never been as beautiful and accessible as they are today. A special thank you to [Max Wheeler](https://github.com/makenosound) and [Aaron Moodie](https://github.com/aaronmoodie) for bringing our Hanakai look and feel to life!

As part of Hanakai, our [guides](/learn) are now combined and much easier to read and search. Just this week we also added our combined [API docs](/api), integrated directly and matching the rest of the site. These are brand new and we expect to do some further polishing, so please take a look and share your feedback!

With the Hanakai launch we also combined our [forum](https://discourse.hanakai.org) and [chat](https://discord.gg/KFCxDmk3JQ), and it's been a pleasure to talk with all of you over the last year.

What I'm most proud of with all of this is how [values-forward](/community) we've been with our new online presence. This is what makes our work worthwhile, and I've loved seeing our values strengthen our community.

## We shipped

**Last year we promised two Hanami releases, and this year we delivered!**

In June we shipped [Hanami 3.0](/blog/2026/06/30/hanami-3-0-in-full-bloom), rounding out the framework with some important features: rebuilt mailers, deep i18n integration, and Minitest support. This release also included optimised component resolution to make your apps over 3x faster.

In December we shipped [Hanami 3.1](/blog/2026/12/21/hanami-3-1-build-reload-repeat), introducing a new error page that your app and gems can extend with their own diagnostics, in-place code reloading, response streaming, lazy view exposures, and much more.

Across these two releases, we made over 300 improvements to Hanami, our most ever in a single year.

**In 2026 we brought renewed attention to our [Dry gems](/dry).** Across all our Dry repos, we merged more PRs than in 2025 and shipped nearly twice as many changes.

Our biggest Dry release was [Dry CLI 2.0](https://discourse.hanakai.org/t/dry-cli-2-0-released/1660), with command namespaces, argument typecasting, styled text, spinners, and much more. Just look at those [release notes](https://discourse.hanakai.org/t/dry-cli-2-0-released/1660)! We also added [built-in params validation to Dry Operation 1.2](/blog/2026/12/15/dry-operation-1-2).

**We also brought JRuby support back to Dry and Hanami.** You can now run your apps on JRuby's high-performance runtime, with real parallel threads and access to the whole Java ecosystem.

This year we began publishing our gems to [gem.coop](https://gem.coop), under the [@hanami](https://gem.coop/@hanami), [@dry](https://gem.coop/@dry), and [@rom](https://gem.coop/@rom) namespaces. Every release now goes to both RubyGems.org and gem.coop, so you can install our gems from whichever you prefer.

## We improved how we work

Alongside all that shipping, we also made our projects safer and easier to maintain:

- Opened private vulnerability reporting on GitHub, and published several releases through GitHub security advisories.
- Released our [AI contributions policy](/ai-policy), placing an emphasis on ownership and real human collaboration.
- Brought all of the Dry and Hanami gems onto our [repo sync](https://github.com/hanakai-rb/repo-sync) and [release automation](https://github.com/hanakai-rb/release-machine) tools, making management and release easier and more reliable.
- Added CI linting across every managed repo.
- Introduced Renovate into our repo sync, ensuring timely updates to CI actions and language versions.

## We did it together

Everything described in this post came from people giving their time to Hanakai and Ruby open source. Thank you to our maintainers team, our class of 2026!

- [Aaron Allen](https://github.com/aaronmallen)
- [Aaron Moodie](https://github.com/aaronmoodie)
- [Adam Lassek](https://github.com/alassek)
- [Andrea Fomera](https://github.com/afomera)
- [Damian C. Rossney](https://github.com/dcr8898)
- [Josephine Hall](https://github.com/josephinehall)
- [Krzysztof Piotrowski](https://github.com/krzykamil)
- [Kyle Plump](https://github.com/kyleplump)
- [Marc Busqué](https://github.com/waiting-for-dev)
- [Max Wheeler](https://github.com/makenosound)
- [Nikita Shilnikov](https://github.com/flash-gordon)
- [Paweł Świątkowski](https://github.com/katafrakt)
- [Philip Arndt](https://github.com/parndt)
- [Ryan Bigg](https://github.com/radar)
- [Sean Collins](https://github.com/cllns)
- [Sven Schwyn](https://github.com/svoop)
- [Tim Riley](https://github.com/timriley)

This year we welcomed [Michael Kohl](https://github.com/citizen428) to our group. Michael started out working on revitalising Rom, and turned out to be an excellent code reviewer across all our projects. I'm excited to work more with Michael next year!

Our community also took Hanami out into the world. At [RubyConf 2026](https://www.rubyevents.org/events/rubyconf-2026), [Carolyn Cole](https://github.com/carolyncole) ran a workshop on porting Rails apps to Hanami, drawing on her team's work on [orcid_princeton_hanami](https://github.com/pulibrary/orcid_princeton_hanami) at Princeton University Library.

## We grew our sponsorship

We ran another [sponsorship drive for 2026](/blog/2026/08/11/sponsor-hanakai-in-2026), featuring Q&As with leading Hanami users. Hello [Pat](/blog/2026/08/19/power-in-numbers-and-pat-allan), [Carolyn](/blog/2026/09/02/thanking-our-silver-sponsors-and-carolyn-cole), and [Edouard](/blog/2026/09/10/thanking-individual-sponsors-edouard-de-labareyre-and-merch)!

We now have 29 individual sponsors, and 14 of you joined this year! We can't wait to send you some [special merch](/blog/2026/09/10/thanking-individual-sponsors-edouard-de-labareyre-and-merch) in 2027.

This year we were thrilled to welcome [**SerpApi**](/blog/2026/05/29/welcome-serpapi) and [**thoughtbot**](/blog/2026/09/29/welcome-thoughtbot) as new business sponsors. They joined **Sidekiq**, **Brandon Weaver**, **FastRuby.io**, **Honeybadger**, and **AppSignal**, who all continued their support for another year.

**Thank you to every one of our sponsors for believing in us and our vision for a diverse future for Ruby!** Through Hanakai, your dollars go a very long way.

We're still working toward enough sponsorship to pay every maintainer a yearly honorarium. We didn't get there this year, but it remains our goal.

## Our plans for 2027

Here's what we plan to do in the coming year:

- **Continue our twice-yearly Hanami releases.** You can look forward to a preview of our first-class extension API, making it possible for any gem to extend Hanami just like our first-party gems.
- **Bring attention back onto Rom,** modernising it for our current ecosystem and addressing the biggest points of user friction.
- **Work down the backlog of issues on our Dry repos.** Now that our tooling is in better shape, we can act on years of user feedback.
- **Establish a formal security updates policy for all our gems.** We'll aim to strike a balance that can work for both our users and our small maintainer team.
- **Grow our teams.** Now that our team has settled, we can bring in new people and give them clear areas to own. We'll be creating opportunities for folks to help with security, fundraising, our socials, and website. I also plan to establish a clear set of governance rules for Hanakai's operation.
- **Enter our third year of funded maintenance.** We owe so much of our momentum to the community's financial support. Years one and two have proven what we can do. Year three can show us whether we can sustain it. We'd love your support.

We'll share more on each of these as we work through the year. In the meantime, [follow my weeknotes](https://timriley.info/tag/continuations) to keep up with the ins and outs of it all.

That's it from us for 2026. Thank you to everyone who contributed to another fantastic year of improvements to the world of Hanakai. We're onto a good thing, and we're looking forward to keeping it going! :hanakai:
