import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { findClosestIndex, findElements, scrollTopToFollow } from "./toc-scroll";

describe(scrollTopToFollow, () => {
  // Three headings 400px apart on the page. Their links are 100px apart in the list. The element
  // that holds the list can scroll 50px.
  const follow = (scrolled: number, remaining = 2000) =>
    scrollTopToFollow({
      stops: [
        { distance: 100 - scrolled, linkTop: 0 },
        { distance: 500 - scrolled, linkTop: 100 },
        { distance: 900 - scrolled, linkTop: 200 },
      ],
      remaining,
      maxScrollTop: 50,
    });

  it("returns the top before the first heading", () => {
    expect(follow(0)).toBe(0);
    expect(follow(100)).toBe(0);
  });

  it("returns a position in proportion to the link when a heading is in place", () => {
    expect(follow(500)).toBe(25);
  });

  it("returns a position in between when the page is between two headings", () => {
    expect(follow(300)).toBe(12.5);
    expect(follow(800)).toBe(43.75);
  });

  it("returns the bottom after the last heading", () => {
    expect(follow(900)).toBe(50);
    expect(follow(1200)).toBe(50);
  });

  it("reaches the bottom at the end of the page when the last heading cannot get into place", () => {
    // The page ends 700px down, so the last heading (at 900px) cannot get into place.
    expect(follow(500, 200)).toBe(25);
    expect(follow(600, 100)).toBe(37.5);
    expect(follow(700, 0)).toBe(50);
  });

  it("returns undefined when the list fits in the element", () => {
    expect(
      scrollTopToFollow({
        stops: [
          { distance: 0, linkTop: 0 },
          { distance: 400, linkTop: 100 },
        ],
        remaining: 1000,
        maxScrollTop: 0,
      }),
    ).toBeUndefined();
  });

  it("returns undefined when there is only one link", () => {
    expect(
      scrollTopToFollow({ stops: [{ distance: 0, linkTop: 0 }], remaining: 1000, maxScrollTop: 50 }),
    ).toBeUndefined();
  });
});

describe(findClosestIndex, () => {
  const values = [0, 1, 3, 10, 11.5];
  it("returns the correct value", () => {
    expect(findClosestIndex(values, 0.6)).toBe(1);
    expect(findClosestIndex(values, 9)).toBe(3);
    expect(findClosestIndex(values, 11)).toBe(4);
    expect(findClosestIndex(values, 100)).toBe(4);
  });
});

describe(findElements, () => {
  let tocContainer: HTMLElement;
  let anchorContainer: HTMLElement;

  beforeEach(() => {
    // Set up DOM structure
    tocContainer = document.createElement("nav");
    tocContainer.innerHTML = `
      <a href="#section1">Section 1</a>
      <a href="#section2">Section 2</a>
      <a href="#section2-1">Section 2.1</a>
      <a href="#byname">By Name</a>
      <div class="indicator" />
    `;

    anchorContainer = document.createElement("div");
    anchorContainer.innerHTML = `
      <h2 id="section1">Section 1</h2>
      <h2 id="section2">Section 2</h2>
      <h3 id="section2-1">Section 2.1</h3>
      <a name="byname">By Name</a>
    `;
    anchorContainer.id = "main-content";
    document.body.appendChild(anchorContainer);
    document.body.appendChild(tocContainer);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("finds anchors by id and name and maps them to TOC links", () => {
    const { anchors, anchorToLinkMap, links } = findElements({
      anchorContainerSelector: "#main-content",
      indicatorSelector: ".indicator",
      linkContainerNode: tocContainer,
      linkSelector: "a[href^='#']",
    });

    expect(anchors.length).toBe(4);

    // Each anchor should map to the correct link
    anchors.forEach((anchor) => {
      const linkTuple = anchorToLinkMap.get(anchor);
      expect(linkTuple).toBeDefined();
      const [link] = linkTuple!;
      expect(link).toBeInstanceOf(HTMLAnchorElement);
      if (anchor.id) {
        expect(link.getAttribute("href")).toBe(`#${anchor.id}`);
      } else if (anchor.getAttribute("name")) {
        expect(link.getAttribute("href")).toBe(`#${anchor.getAttribute("name")}`);
      }
    });

    expect(links.length).toBe(4);
  });

  it("throws if a TOC link is missing its anchor", () => {
    tocContainer.innerHTML += `<a href="#missing">Missing</a>`;
    expect(() =>
      findElements({
        anchorContainerSelector: "#main-content",
        indicatorSelector: ".indicator",
        linkContainerNode: tocContainer,
        linkSelector: "a[href^='#']",
      }),
    ).toThrow(/Anchor missing for link with href: #missing/);
  });

  it("uses document as anchor container if selector is not provided", () => {
    const { anchors } = findElements({
      anchorContainerSelector: undefined,
      indicatorSelector: ".indicator",
      linkContainerNode: tocContainer,
      linkSelector: "a[href^='#']",
    });

    expect(anchors.length).toBe(4);
  });

  it("throws if anchor container selector is invalid", () => {
    expect(() =>
      findElements({
        anchorContainerSelector: "#does-not-exist",
        indicatorSelector: ".indicator",
        linkContainerNode: tocContainer,
        linkSelector: "a[href^='#']",
      }),
    ).toThrow(/Anchor container not found in document/);
  });

  it("returns undefined for indicator if selector does not match", () => {
    const { indicator } = findElements({
      anchorContainerSelector: "#main-content",
      linkContainerNode: tocContainer,
      linkSelector: "a[href^='#']",
      indicatorSelector: ".does-not-exist",
    });
    expect(indicator).toBeUndefined();
  });

  it("returns the indicator element if selector matches", () => {
    const indicator = document.createElement("div");
    indicator.className = "toc-indicator";
    document.body.appendChild(indicator);

    const result = findElements({
      anchorContainerSelector: "#main-content",
      linkContainerNode: tocContainer,
      linkSelector: "a[href^='#']",
      indicatorSelector: ".toc-indicator",
    });
    expect(result.indicator).toBe(indicator);

    indicator.remove();
  });
});
