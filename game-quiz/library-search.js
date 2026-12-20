(() => {
  "use strict";
  const field = document.getElementById("searchBox");
  const count = document.getElementById("quiz-search-count");
  const normalize = text => text.normalize("NFKC").toLowerCase()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  const groups = Array.from(document.querySelectorAll(".jump a[href^='#']"), link => {
    const section = document.getElementById(link.hash.slice(1));
    const entries = Array.from(section.querySelectorAll(".qrow"), row => ({
      row,
      // Keep dates, link status and report controls out of question searches.
      searchable: normalize([row.id, ...Array.from(row.querySelectorAll(":scope > h3, :scope > p"),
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
  window.addEventListener("pageshow", filter);
})();
