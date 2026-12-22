(() => {
  "use strict";

  const liveHosts = ["pareasobi.com", "www.pareasobi.com"];
  function eligible() {
    return location.protocol === "https:" &&
      liveHosts.includes(location.hostname) && window.top === window &&
      !location.search && document.documentElement.lang.split("-")[0] === "ja" &&
      navigator.globalPrivacyControl !== true &&
      navigator.doNotTrack !== "1" && window.doNotTrack !== "1" &&
      !document.querySelector('meta[http-equiv="refresh" i]') &&
      !Array.from(document.querySelectorAll('meta[name="robots" i],meta[name="googlebot" i]'))
        .some(meta => /(?:^|[\s,])(noindex|none)(?:$|[\s,])/i.test(meta.content));
  }
  if (!eligible()) return;

  const block = document.querySelector(".pare-advertising");
  const unit = block?.querySelector("ins.adsbygoogle");
  if (!unit || block.dataset.observing ||
      document.querySelectorAll(".pare-advertising").length !== 1 ||
      document.querySelectorAll("ins.adsbygoogle").length !== 1) return;
  // Do not start a second loader if an extension or legacy page already supplied one.
  if (document.querySelector('script[src*="/pagead/js/adsbygoogle.js"]')) return;

  const publisher = document.querySelector(
    'meta[name="google-adsense-account"]',
  )?.content;
  if (
    document.querySelectorAll('meta[name="google-adsense-account"]').length !== 1 ||
    publisher !== unit.dataset.adClient ||
    !/^ca-pub-[0-9]{16}$/.test(publisher) ||
    !/^[0-9]{10}$/.test(unit.dataset.adSlot)
  )
    return;

  const kind = block.dataset.guideBanner;
  if (!kind && !["/about.html", "/faq.html", "/guide.html"].includes(location.pathname)) return;
  if (kind) {
    const allowed = {
      "atelier-guide": "/tile-atelier/guide/",
      "first-move": "/first-move/",
      "books": "/puzzle-books/",
      "casual": "/kuuki/",
      "quiz": "/game-quiz/library.html",
      "sources": "/game-quiz/about.html",
      "sudoku-guide": "/nanpure/guide/",
      "sudoku-sudoku-types": "/nanpure/sudoku-types/",
      "sudoku-print": "/nanpure/print/",
      "sudoku-killer-sudoku": "/nanpure/killer-sudoku/",
      "sudoku-large-sudoku": "/nanpure/large-sudoku/",
      "sudoku-daily-sudoku": "/nanpure/daily-sudoku/",
      "sudoku-shirupure": "/nanpure/shirupure/",

      guide: "/paledrop/guide/",
      slither: "/slitherlink/guide.html",
    };
    if (location.pathname.replace(/index\.html$/, "") !== allowed[kind]) return;
  }
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  if (document.querySelectorAll('link[rel="canonical"]').length !== 1) return;
  if (canonical !== "https://pareasobi.com" + location.pathname.replace(/index\.html$/, "")) return;
  if (!window.IntersectionObserver) return;
  block.dataset.observing = "true";
  const choices = document.querySelector("#pare-ad-privacy");
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push({
    CONSENT_API_READY() {
      if (
        choices &&
        typeof window.googlefc.showRevocationMessage === "function"
      ) {
        choices.hidden = false;
        choices.onclick = () => window.googlefc.showRevocationMessage();
      }
    },
  });

  function requestBanner() {
    const loader = document.createElement("script");
    loader.async = true;
    loader.crossOrigin = "anonymous";
    loader.src =
      "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
      publisher;
    loader.addEventListener(
      "error",
      () => {
        block.hidden = true;
      },
      { once: true },
    );
    block.hidden = false;
    document.head.append(loader);

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      block.hidden = true;
    }
  }

  // Keep editorial pages free of third-party requests until the unit is near the viewport.
  // Observe the end of the content even for long, filtered or dynamic lists.
  const print = window.matchMedia("print");
  const anchor = document.createElement("div");
  anchor.setAttribute("aria-hidden", "true");
  anchor.style.cssText = "height:1px;width:100%;pointer-events:none;grid-column:1/-1";
  block.before(anchor);
  const preloadDistance = 180;
  let near = false;
  function placementReady() {
    // Fail closed if a stylesheet is missing, content is hidden, or the
    // build has left an empty shell or lost the policy link.
    const style = getComputedStyle(block);
    if (style.position !== "static" || !(parseFloat(style.marginTop) >= 150)) return false;
    // A hidden ancestor, a zero-size box, or fully transparent copy does
    // not count as a readable disclosure or article. The slot is still hidden.
    // Ignore text that is entirely outside a clipping container. The article
    // and footer can be below the fold, so do not intersect with the viewport.
    const readable = (el, rect, line = false) => {
      let {top, bottom, left, right} = rect;
      for (let current = el; current; current = current.parentElement) {
        const css = getComputedStyle(current);
        if (css.visibility !== "visible" || css.opacity === "0" ||
            css.display === "none" || css.contentVisibility === "hidden" ||
            current.matches('[hidden], [inert], [aria-hidden="true"]')) return false;
        if (css.overflowX !== "visible" || css.overflowY !== "visible") {
          const box = current.getBoundingClientRect();
          if (css.overflowX !== "visible") {
            left = Math.max(left, box.left);
            right = Math.min(right, box.right);
          }
          if (css.overflowY !== "visible") {
            top = Math.max(top, box.top);
            bottom = Math.min(bottom, box.bottom);
          }
          if (right <= left || bottom <= top) return false;
        }
      }
      // A link can have visible padding while its text is clipped.
      return !line || (bottom - top >= rect.height * .75 && right - left >= rect.width * .75);
    };
    const visible = el => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || !el.innerText.trim()) return false;
      // A wrapped inline link can have zero line-box height with fallback fonts.
      if (r.height < 1 && getComputedStyle(el).display !== "inline") return false;
      return readable(el, r);
    };
    const hasCopy = (node, policyLink = false) => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        const parent = text.parentElement;
        if (!text.data.trim() || parent.closest("script,style")) continue;
        if (!policyLink && parent.closest("a,button,nav,aside,footer,header,[role=status],[role=alert]")) continue;
        range.selectNodeContents(text);
        for (const rect of range.getClientRects()) {
          if (rect.width >= 1 && rect.height >= 1 && readable(parent, rect, true)) return true;
        }
      }
      return false;
    };
    const disclosure = Array.from(document.querySelectorAll('a[href*="privacy.html"], a[href*="ads-policy.html"]')).some(a => {
      if (a.closest('[hidden], [inert], [aria-hidden="true"]') || !visible(a) || !hasCopy(a, true)) return false;
      try {
        const url = new URL(a.href);
        return url.origin === location.origin &&
          ["/privacy.html", "/game-quiz/privacy.html", "/game-quiz/ads-policy.html"].includes(url.pathname);
      } catch { return false; }
    });
    if (!disclosure) return false;
    const main = document.querySelector("main");
    const label = block.querySelector(".pare-ad-label");
    if (!main || !label || label.textContent.trim() !== "広告" ||
        label.closest('[inert], [aria-hidden="true"]') || label.hidden ||
        label.getClientRects().length && !visible(label)) return false;
    const labelStyle = getComputedStyle(label);
    if (labelStyle.display === "none" || labelStyle.opacity === "0" ||
        labelStyle.visibility !== "visible" || style.opacity === "0") return false;
    // The ad label is itself a paragraph. Footer links are not article content.
    // Exclude single-message screens even if their footer and ad slot are intact.
    let first;
    for (const node of main.querySelectorAll("p, summary, article, li, .card")) {
      if (node.closest("aside, footer, nav, header, [hidden], [inert], [aria-hidden=true], [role=status], [role=alert], #noHit, #emptyResults")) continue;
      // Work with the rendered page. Detached textContent also includes
      // hidden menu captions and labels that do not appear on the screen.
      if (!visible(node) || !hasCopy(node)) continue;
      // Count sibling paragraphs inside an article, never the parent and its own text twice.
      if (first && !first.contains(node)) return true;
      first = node;
    }
    return false;
  }
  function maybeRequest() {
    if (!near || document.hidden || print.matches || !anchor.isConnected || !block.isConnected) return;
    if (!eligible() || document.querySelector('script[src*="/pagead/js/adsbygoogle.js"]')) return;
    if (canonical !== "https://pareasobi.com" + location.pathname.replace(/index\.html$/, "")) return;
    if (document.querySelector("#searchBox")?.value) return;
    if (document.querySelector('#shelves .openbtn[aria-expanded="true"]')) return;
    if (document.querySelector("dialog[open]")) return;
    if (document.querySelector("#pbOverlay:not([hidden])")) return;
    // Require actual entries. A search hint or an empty favorites view is not a list.
    const visibleEntry = selector => Array.from(document.querySelectorAll(selector)).some(el =>
      el.getClientRects().length && getComputedStyle(el).visibility === "visible" && el.textContent.trim());
    if (kind === "books" && !visibleEntry("#shelves .openbtn")) return;
    if (kind === "quiz" && !visibleEntry(".qrow")) return;
    if (kind === "casual" && (!document.querySelector('#k-filters :is([data-set="home"], [data-set="all"])[aria-pressed="true"]')
        || !visibleEntry(".gamebox > a.card"))) return;
    // Clearing a filter can move the anchor before IntersectionObserver updates.
    const rect = anchor.getBoundingClientRect();
    if (rect.width < 200 || rect.bottom < 0 ||
        rect.top > document.documentElement.clientHeight + preloadDistance) return;
    if (!placementReady()) return;
    sizeObserver?.disconnect();
    print.removeEventListener?.("change", maybeRequest);
    observer.disconnect();
    stateObserver.disconnect();
    document.removeEventListener("input", maybeRequest);
    document.removeEventListener("visibilitychange", maybeRequest);
    anchor.remove();
    requestBanner();
  }
  const observer = new IntersectionObserver((entries) => {
    near = entries[entries.length - 1].isIntersecting;
    maybeRequest();
  }, {rootMargin: `0px 0px ${preloadDistance}px`});
  // Re-evaluate when a dialog closes or a dynamic catalogue finishes loading.
  const stateObserver = new MutationObserver(maybeRequest);
  stateObserver.observe(document.body, {subtree:true, attributes:true, attributeFilter:["open","hidden","aria-expanded","aria-pressed"]});
  const sizeObserver = window.ResizeObserver ? new ResizeObserver(maybeRequest) : null;
  sizeObserver?.observe(anchor);
  print.addEventListener?.("change", maybeRequest);
  const shelves = document.querySelector("#shelves");
  if (shelves) stateObserver.observe(shelves, {childList:true,subtree:true,attributes:true,attributeFilter:["aria-expanded"]});
  document.addEventListener("input", maybeRequest);
  observer.observe(anchor);
  document.addEventListener("visibilitychange", maybeRequest);
})();
