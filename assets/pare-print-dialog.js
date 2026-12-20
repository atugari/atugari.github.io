// Shared keyboard and focus handling for the two Japanese print previews.
(() => {
  const backdrop = document.getElementById('printDlg');
  const panel = backdrop.querySelector('[role="dialog"]');
  const cancel = document.getElementById('dlgCancel');
  let trigger;
  document.addEventListener('click', event => {
    if (!backdrop.hidden) return;
    const button = event.target.closest('.tilePrint,.lv-print,#printOne,#print-one');
    if (button) trigger = button;
  }, true);
  new MutationObserver(() => {
    if (backdrop.hidden) {
      if (trigger && trigger.isConnected) trigger.focus({preventScroll:true});
      trigger = null;
    } else {
      panel.scrollTop = 0;
      panel.focus({preventScroll:true});
    }
  }).observe(backdrop, {attributes:true,attributeFilter:['hidden']});
  panel.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') { event.preventDefault(); cancel.click(); return; }
    if (event.key !== 'Tab') return;
    const choices = [...panel.querySelectorAll('input:checked,input[type=checkbox],button')]
      .filter(el => !el.disabled && el.getClientRects().length);
    const first = choices[0], last = choices[choices.length-1];
    if (event.shiftKey && (event.target === first || event.target === panel)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault(); first.focus();
    }
  });
})();
