import type { ViewFn } from "@icelab/defo";

import { debounce } from "lodash-es";

type Props = {
  anchorContainerSelector?: string;
  indicatorSelector?: string;
  linkSelector?: string;
  // Optional: selector for the scrollable element that holds the links. The indicator moves with
  // this element's scroll offset. When the list of links is taller than the element, the element
  // scrolls in step with the page, to keep the active link in view.
  scrollReferenceSelector?: string;
};

export const tocScrollViewFn: ViewFn<Props> = (
  linkContainerNode: HTMLElement,
  {
    anchorContainerSelector,
    indicatorSelector = ".toc-indicator",
    linkSelector = "a[href^='#']",
    scrollReferenceSelector,
  }: Props,
) => {
  const { anchors, anchorToLinkMap, indicator, links } = findElements({
    anchorContainerSelector,
    indicatorSelector,
    linkContainerNode,
    linkSelector,
  });

  // Resolve optional scroll reference element (e.g. a scrollable content container)
  const scrollReferenceEl = scrollReferenceSelector
    ? (document.querySelector<HTMLElement>(scrollReferenceSelector) ?? undefined)
    : undefined;

  const firstAnchor = anchors[0];

  // Failed to find anything, bail out
  if (!indicator || !firstAnchor || links.length == 0) {
    return {
      destroy: () => {},
    };
  }

  // Determine the initial position of the indicator (based on the position of the first link
  // element)
  const [firstLink] = anchorToLinkMap.get(firstAnchor)!;
  let indicatorPosition = {
    x: 0,
    y: firstLink?.offsetTop ?? 0,
    initialY: firstLink?.offsetTop ?? 0,
    scale: 0,
  };

  const activeClasses = ["font-bold", "b-primary", "tracking-tight"];
  const xOffset = 11;
  const xOffsetDepth = 0;

  // The indicator sits outside the scroll reference element, so it does not scroll with the links.
  // We move it by the element's scroll offset with the `translate` property, and we move it to the
  // active link with the `transform` property. Only `transform` has a transition. So the indicator
  // glides from one link to the next, and it stays next to its link at every moment while the
  // links scroll.
  //
  // The scale in `transform` hides and shows the indicator. A class hides the indicator before
  // this code runs. Here we hide it with `transform` in place of the class, with no transition.
  indicator.style.transitionProperty = "none";
  indicator.style.transform = "scale(0)";
  indicator.style.scale = "1";
  // Reading a layout value makes the browser apply the styles above before the transition is
  // turned on.
  void indicator.offsetWidth;
  indicator.style.transitionProperty = "transform";
  const syncIndicatorToScroll = () => {
    indicator.style.translate = `0 ${-(scrollReferenceEl?.scrollTop ?? 0)}px`;
  };

  // Scroll the scroll reference element in step with the page, when the list of links is taller
  // than the element. See `scrollTopToFollow`.
  const followPage = () => {
    // Do nothing when the element is hidden.
    if (!scrollReferenceEl || scrollReferenceEl.clientHeight === 0) return;

    const threshold = window.innerHeight * WINDOW_THRESHOLD_PERCENTAGE;
    const top = scrollTopToFollow({
      stops: anchors.map((anchor) => ({
        distance: anchor.getBoundingClientRect().top - threshold,
        linkTop: anchorToLinkMap.get(anchor)![0].offsetTop,
      })),
      remaining: document.documentElement.scrollHeight - window.innerHeight - window.scrollY,
      maxScrollTop: scrollReferenceEl.scrollHeight - scrollReferenceEl.clientHeight,
    });
    if (top === undefined) return;

    scrollReferenceEl.scrollTop = top;
    syncIndicatorToScroll();
  };

  // Run `followPage` at most once for each frame.
  let followFrame: number | undefined;
  const onFollowScroll = () => {
    followFrame ??= requestAnimationFrame(() => {
      followFrame = undefined;
      followPage();
    });
  };

  const onChangeAnchor = (activeAnchor: HTMLElement | undefined) => {
    requestAnimationFrame(() => {
      const wasHidden = indicatorPosition.scale === 0;

      // Remove active class from all links
      links.forEach((node) => node.classList.remove(...activeClasses));

      // Find the active link tuple
      const activeLinkTuple = activeAnchor ? anchorToLinkMap.get(activeAnchor) : undefined;
      if (activeLinkTuple) {
        const [activeLinkNode, depth] = activeLinkTuple;
        // Add the active class
        activeLinkNode.classList.add(...activeClasses);
        // Calculate the position of the indicator
        indicatorPosition = {
          ...indicatorPosition,
          x: xOffset + depth * xOffsetDepth,
          y: activeLinkNode.offsetTop + activeLinkNode.offsetHeight / 2 - 9,
          scale: 1,
        };
      } else {
        // If no match, set the x offset to 0 to hide it
        indicatorPosition.scale = 0;
        indicatorPosition.x = 0;
      }
      // Calculate the rotation between the initial position and current one
      const circumference = 2 * Math.PI * indicator.offsetWidth;
      const distance = Math.abs(indicatorPosition.initialY - indicatorPosition.y);
      const rotationInDegrees = (distance / circumference) * 360;
      const transformWithScale = (scale: number) =>
        `translate(${indicatorPosition.x}px, ${indicatorPosition.y}px) rotate(${rotationInDegrees}deg) scale(${scale})`;

      // When the indicator is hidden, put it next to the link with no transition, at a scale of
      // zero. It then grows in place. Without this step it would travel to the link from where it
      // was before, for example from the top of the list when the page loads at a heading.
      if (wasHidden && indicatorPosition.scale > 0) {
        indicator.style.transitionProperty = "none";
        indicator.style.transform = transformWithScale(0);
        // Reading a layout value makes the browser apply the styles above before the transition
        // is turned back on.
        void indicator.offsetWidth;
        indicator.style.transitionProperty = "transform";
      }

      // Apply the transform
      indicator.style.transform = transformWithScale(indicatorPosition.scale);
    });
  };

  const rawScrollFn = createOnScrollFn({ anchors, onChangeAnchor });

  // Reverse map for click handling: link → anchor
  const linkToAnchorMap = new Map<HTMLAnchorElement, HTMLElement>();
  anchorToLinkMap.forEach(([link], anchor) => {
    linkToAnchorMap.set(link, anchor);
  });

  // Suppresses position-based detection while a click-triggered scroll animation is running.
  // Cleared 300ms after the last scroll event fires (i.e. once the animation has settled).
  let clickScrollActive = false;
  const onClickScrollEnd = debounce(() => {
    clickScrollActive = false;
  }, 300);

  const scrollHandler = () => {
    if (clickScrollActive) {
      // Keep resetting the settle timer while scroll events are still firing
      onClickScrollEnd();
      return;
    }
    rawScrollFn();
  };

  const onScroll = debounce(scrollHandler, 20, { maxWait: 150 });

  // On click, immediately highlight the target anchor and suppress scroll-based detection
  // until the scroll animation settles.
  const onLinkClick = (e: Event) => {
    const anchor = linkToAnchorMap.get(e.currentTarget as HTMLAnchorElement);
    if (anchor) {
      onChangeAnchor(anchor);
      clickScrollActive = true;
    }
  };
  links.forEach((link) => link.addEventListener("click", onLinkClick));

  window.addEventListener("scroll", onScroll);
  window.addEventListener("scroll", onFollowScroll, { passive: true });
  window.addEventListener("resize", onFollowScroll);
  // The reader can scroll the list of links too. Keep the indicator next to its link.
  if (scrollReferenceEl) {
    scrollReferenceEl.addEventListener("scroll", syncIndicatorToScroll, { passive: true });
  }

  // Run immediately so the correct anchor is highlighted on page load
  rawScrollFn();
  followPage();
  syncIndicatorToScroll();

  return {
    destroy: () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onFollowScroll);
      window.removeEventListener("resize", onFollowScroll);
      if (followFrame !== undefined) cancelAnimationFrame(followFrame);
      if (scrollReferenceEl) {
        scrollReferenceEl.removeEventListener("scroll", syncIndicatorToScroll);
      }
      indicator.style.transitionProperty = "";
      indicator.style.translate = "";
      indicator.style.transform = "";
      indicator.style.scale = "";
      links.forEach((link) => {
        link.removeEventListener("click", onLinkClick);
        link.classList.remove(...activeClasses);
      });
    },
  };
};

/**
 * Find all the elements we need:
 */
export function findElements({
  anchorContainerSelector,
  indicatorSelector,
  linkContainerNode,
  linkSelector,
}: {
  anchorContainerSelector: string | undefined;
  indicatorSelector: string | undefined;
  linkContainerNode: HTMLElement;
  linkSelector: string;
}) {
  // Resolve the links
  const links = Array.from(linkContainerNode.querySelectorAll<HTMLAnchorElement>(linkSelector));
  // Resolve the indicator
  const indicator = indicatorSelector
    ? (document.querySelector<HTMLElement>(indicatorSelector) ?? undefined)
    : undefined;

  // Resolve the container
  let anchorContainer: ParentNode = document;
  if (anchorContainerSelector) {
    const foundAnchorContainer = document.querySelector(anchorContainerSelector);
    if (foundAnchorContainer) {
      anchorContainer = foundAnchorContainer;
    } else {
      throw new Error("Anchor container not found in document");
    }
  }

  // Create a Map of the anchors to the [linkNode, linkDepth]
  const anchorToLinkMap = new Map<HTMLElement, [HTMLAnchorElement, number]>();

  // Iterate over the links and resolve their anchors.
  links.forEach((link) => {
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("#")) return;
    const id = href.slice(1);
    // Try to find by ID or by name
    const anchor =
      anchorContainer.querySelector<HTMLElement>(`#${CSS.escape(id)}`) ||
      anchorContainer.querySelector<HTMLElement>(`[name="${CSS.escape(id)}"]`);
    if (anchor) {
      const depth = parseInt(link.dataset.depth || "0", 10);
      anchorToLinkMap.set(anchor, [link, depth]);
    } else {
      throw new Error(`Anchor missing for link with href: ${href}`);
    }
  });

  // Extract the anchors
  const anchors = Array.from(anchorToLinkMap.keys());

  return {
    anchors,
    anchorToLinkMap,
    indicator,
    links,
  };
}

/**
 * findClosestIndex
 * Find the value in the passed array closest to the `target`.
 * @example
 * const values = [1,2,10]
 * findClosestIndex(values, 9)
 * // -> 2
 */
export function findClosestIndex(arr: number[], target: number) {
  return arr.reduce((closestIndex, curr, i) => {
    const closestIndexValue = arr[closestIndex] ?? 0;
    if (Math.abs(curr - target) < Math.abs(closestIndexValue - target)) {
      return i;
    } else {
      return closestIndex;
    }
  }, 0);
}

/**
 * scrollTopToFollow
 * Find the scroll position for a scrolling element that holds a list of links, so that the list
 * scrolls in step with the page. Returns undefined when the list fits in the element.
 *
 * Each stop is a heading on the page and its link in the list. When a heading is at the place in
 * the window where its link becomes active, the element's position is in proportion to how far
 * down the list the link is: the top for the first link, and the bottom for the last link. When
 * the page is between two headings, the position is between the positions for those headings, in
 * proportion. So the list moves a little for each small scroll of the page, and the active link
 * moves steadily from the top of the element to the bottom.
 *
 * The last headings on a page often cannot reach that place in the window, because the page ends
 * first. The element reaches the bottom when the page reaches its end.
 * @example
 * // The page is half way between two headings.
 * scrollTopToFollow({
 *   stops: [
 *     { distance: -200, linkTop: 0 },
 *     { distance: 200, linkTop: 100 },
 *   ],
 *   remaining: 1000,
 *   maxScrollTop: 50,
 * })
 * // -> 25
 */
export function scrollTopToFollow({
  stops,
  remaining,
  maxScrollTop,
}: {
  // One for each heading, in page order. `distance` is how far (in px) the page must scroll down
  // to bring the heading to the place where its link becomes active. It is negative when the
  // heading is past that place. `linkTop` is the top of the heading's link in the list.
  stops: { distance: number; linkTop: number }[];
  // How far (in px) the page can still scroll down.
  remaining: number;
  // The furthest the element can scroll: its `scrollHeight` less its `clientHeight`.
  maxScrollTop: number;
}) {
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last || maxScrollTop <= 0 || last.linkTop <= first.linkTop) return undefined;

  // The headings the page can reach, then the end of the page, which stands for the last link.
  const points = [...stops.filter((stop) => stop.distance < remaining), { distance: remaining, linkTop: last.linkTop }];

  // Find the place in the list that matches the page's position.
  let linkTop = first.linkTop;
  for (const [index, point] of points.entries()) {
    if (point.distance > 0) {
      const previous = points[index - 1];
      if (previous) {
        const progress = -previous.distance / (point.distance - previous.distance);
        linkTop = previous.linkTop + (point.linkTop - previous.linkTop) * progress;
      }
      break;
    }
    linkTop = point.linkTop;
  }

  const progress = (linkTop - first.linkTop) / (last.linkTop - first.linkTop);
  return Math.min(1, Math.max(0, progress)) * maxScrollTop;
}

// How much of the window to offset the scroll-comparison value by
const WINDOW_THRESHOLD_PERCENTAGE = 0.075;

/**
 * Create the onScroll function
 */
function createOnScrollFn({
  anchors,
  onChangeAnchor,
}: {
  anchors: HTMLElement[];
  onChangeAnchor: (activeAnchor: HTMLElement | undefined) => void;
}) {
  return async () => {
    const viewportMarginThreshold = window.innerHeight * WINDOW_THRESHOLD_PERCENTAGE;
    const yPositions: number[] = [];

    // Create an array of Promises and their resolver functions that matches the length of the
    // `anchors` array.
    const resolverFns: ((value: void | PromiseLike<void>) => void)[] = [];
    const promises = anchors.map(
      () =>
        new Promise<void>((resolve) => {
          resolverFns.push(resolve);
        }),
    );

    // This abuses IntersectionObserver to get the positions of each anchor element without causing
    // reflows (which would occur when using `getBoundingClientRect` directly).
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const { target, boundingClientRect } = entry;
        const index = anchors.indexOf(target as HTMLElement);

        const { y } = boundingClientRect;
        yPositions[index] = y;

        // Find the corresponding resolvedFn and call it.
        const resolverFn = resolverFns[index];
        if (resolverFn) {
          resolverFn();
        } else {
          throw new Error("Mismatch between expect entries and resolvers");
        }
      }

      // Disconnect the observer immediately after the entry resolves
      observer.disconnect();
    });

    // Trigger observer for each anchor
    anchors.forEach((anchor) => observer.observe(anchor));

    // Wait for every item to be measured.
    await Promise.all(promises);

    // When scrolled to the bottom, headings near the end of the page can’t reach the threshold
    // because there isn’t enough content below them. Select the last anchor directly.
    const isAtBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    if (isAtBottom) {
      onChangeAnchor(anchors[anchors.length - 1]);
      return;
    }

    // Prepend the (negative) scroll offset so that findClosestIndex doesn’t always select
    // the first anchor when none have crossed the threshold yet (e.g. at the top of the page).
    const effectiveScrollOffset = window.scrollY * -1;
    yPositions.unshift(effectiveScrollOffset);

    // Find the closest matching position (subtract 1 to account for the prepended scroll offset)
    const closestIndex = findClosestIndex(yPositions, viewportMarginThreshold) - 1;
    onChangeAnchor(anchors[closestIndex]);
  };
}
