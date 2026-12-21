(() => {
  "use strict";
  const field = document.getElementById("searchBox");
  const count = document.getElementById("quiz-search-count");
  const normalize = text => text.normalize("NFKC").toLowerCase()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  const label = document.querySelector('label[for="searchBox"]');
  if (label) label.textContent = "問題・答え・解説・資料名から探す";
  function referenceWords(row) {
    return Array.from(row.querySelectorAll(".cite"), cite => {
      const title = cite.querySelector("a:not(.report-source)");
      // When the URL is paused, the publication title remains as a text node.
      const plain = Array.from(cite.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent);
      const locator = cite.querySelector("small:not(.link-info)")?.textContent || "";
      return [title?.textContent || plain.join(" "), locator.replace(/^確認する箇所：/, "")].join(" ");
    }).join(" ");
  }
  const groups = Array.from(document.querySelectorAll(".jump a[href^='#']"), link => {
    const section = document.getElementById(link.hash.slice(1));
    const entries = Array.from(section.querySelectorAll(".qrow"), row => ({
      row,
      // Keep dates, link status and report controls out of question searches.
      searchable: normalize([row.id, referenceWords(row), ...Array.from(row.querySelectorAll(":scope > h3, :scope > p"),
        part => part.textContent.replace(/^答え：/, ""))].join(" "))
    }));
    return { link, section, entries };
  });
  function filter() {
    const terms = normalize(field.value).trim().split(/\s+/u).filter(Boolean);
    let total = 0;
    for (const { link, section, entries } of groups) {
      let visible = 0;
      for (const { row, searchable } of entries) {
        const match = terms.every(term => searchable.includes(term));
        if (row.hidden === match) row.hidden = !match;
        if (match) visible++;
      }
      link.hidden = section.hidden = !visible;
      total += visible;
    }
    count.textContent = !terms.length ? "" : total
      ? total.toLocaleString("ja") + "問が見つかりました。"
      : "該当する問題がありません。言葉を短くするか、別の表記で試してください。";
  }
  field.closest(".quiz-search").hidden = false;
  field.addEventListener("input", filter);
  document.getElementById("quiz-reset").addEventListener("click", () => {
    field.value = "";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.focus();
  });
  function revealQuestion() {
    const row = document.getElementById(location.hash.slice(1));
    if (!row?.classList.contains("qrow") || !row.closest("[hidden]")) return;
    field.value = "";
    filter();
    row.scrollIntoView({block: "start"});
  }
  window.addEventListener("pageshow", () => { filter(); revealQuestion(); });
  window.addEventListener("hashchange", revealQuestion);
})();
