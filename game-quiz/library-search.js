(() => {
  "use strict";
  const field = document.getElementById("quiz-search");
  const count = document.getElementById("quiz-search-count");
  const normalize = text => text.normalize("NFKC").toLocaleLowerCase("ja");
  const entries = Array.from(document.querySelectorAll(".qrow"), row => ({
    row,
    searchable: normalize([row.id, row.querySelector("h3").textContent, row.querySelector("b").textContent].join(" ")),
  }));
  field.closest(".quiz-search").hidden = false;

  field.addEventListener("input", () => {
    const terms = normalize(field.value).trim().split(/\s/u).filter(Boolean);
    let visible = 0;
    for (const { row, searchable } of entries) {
      const matches = terms.every(term => searchable.includes(term));
      row.hidden = !matches;
      if (matches) visible += 1;
    }
    count.textContent = terms.length
      ? visible.toLocaleString("ja") + "件の問題が見つかりました。"
      : "";
  });
})();
