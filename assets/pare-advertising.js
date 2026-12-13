(() => {
  "use strict";

  const liveHosts = ["pareasobi.com", "www.pareasobi.com"];
  if (
    location.protocol !== "https:" ||
    !liveHosts.includes(location.hostname) ||
    window.top !== window ||
    location.search ||
    navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === "1" || window.doNotTrack === "1" ||
    document.querySelector('meta[name="robots" i][content*="noindex" i]')
  )
    return;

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
      "home": "/",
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
  let near = false;
  function maybeRequest() {
    if (!near || document.hidden || print.matches || !anchor.isConnected || !block.isConnected) return;
    if (location.search || document.querySelector('script[src*="/pagead/js/adsbygoogle.js"]')) return;
    if (kind === "casual" && document.querySelector("#searchBox")?.value.trim()) return;
    if (document.querySelector("dialog[open]")) return;
    if (document.querySelector("#pbOverlay:not([hidden])")) return;
    if (kind === "books" && !document.querySelector("#shelves > *")) return;
    if (anchor.getBoundingClientRect().width < 200) return;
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
  }, {rootMargin: "0px 0px 180px"});
  // Re-evaluate when a dialog closes or a dynamic catalogue finishes loading.
  const stateObserver = new MutationObserver(maybeRequest);
  stateObserver.observe(document.body, {subtree:true, attributes:true, attributeFilter:["open","hidden"]});
  const sizeObserver = window.ResizeObserver ? new ResizeObserver(maybeRequest) : null;
  sizeObserver?.observe(anchor);
  print.addEventListener?.("change", maybeRequest);
  const shelves = document.querySelector("#shelves");
  if (shelves) stateObserver.observe(shelves, {childList:true});
  document.addEventListener("input", maybeRequest);
  observer.observe(anchor);
  document.addEventListener("visibilitychange", maybeRequest);
})();
