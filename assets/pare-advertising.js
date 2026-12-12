(() => {
  "use strict";

  const liveHosts = ["pareasobi.com", "www.pareasobi.com"];
  if (
    location.protocol !== "https:" ||
    !liveHosts.includes(location.hostname) ||
    window.top !== window
  )
    return;

  const block = document.querySelector(".pare-advertising");
  const unit = block?.querySelector("ins.adsbygoogle");
  if (!unit || document.querySelectorAll(".pare-advertising").length !== 1) return;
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
  const title = kind === "title";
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

      title: "/paledrop/",
      guide: "/paledrop/guide/",
      slither: "/slitherlink/guide.html",
    };
    if (kind.startsWith("sudoku-") && location.search) return;
    if (location.pathname.replace(/index\.html$/, "") !== allowed[kind]) return;
  }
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

    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.push({});
  }

  // Keep editorial pages free of third-party requests until the unit is near the viewport.
  // Observe the end of the content even for long, filtered or dynamic lists.
  if (!window.IntersectionObserver) return;
  const anchor = document.createElement("div");
  anchor.setAttribute("aria-hidden", "true");
  anchor.style.cssText = "height:1px;width:100%;pointer-events:none;grid-column:1/-1";
  block.before(anchor);
  let near = false;
  function maybeRequest() {
    if (!near || document.hidden || !anchor.isConnected || !block.isConnected) return;
    if (
      title &&
      (document.body.dataset.mode !== "home" ||
        document.getElementById("app")?.inert ||
        !block.closest("#about"))
    )
      return;
    if (document.querySelector("#pbOverlay:not([hidden])")) return;
    if (kind === "books" && !document.querySelector("#shelves > *")) return;
    if (block.parentElement.getBoundingClientRect().width < 200) return;
    observer.disconnect();
    document.removeEventListener("visibilitychange", maybeRequest);
    anchor.remove();
    requestBanner();
  }
  const observer = new IntersectionObserver((entries) => {
    near = entries[entries.length - 1].isIntersecting;
    maybeRequest();
  }, {rootMargin: "0px 0px 180px"});
  observer.observe(anchor);
  document.addEventListener("visibilitychange", maybeRequest);
})();
