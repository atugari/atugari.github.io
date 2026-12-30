(() => {
  const notes = document.getElementById('play-notes');
  const stage = document.getElementById('play-stage');
  const back = document.getElementById('return-play');
  if (!notes || !stage || !back) return;
  // Some games use the fragment to hold a room or a challenge. Keep it intact.
  back.hidden = false;
  back.addEventListener('click', () => {
    stage.tabIndex = -1;
    stage.focus({preventScroll:true});
    window.scrollTo(0, 0);
  });
  window.addEventListener('keydown', event => {
    if (!document.querySelector('dialog[open]') &&
        (notes.contains(event.target) || stage.getBoundingClientRect().bottom < innerHeight / 2)) {
      event.stopPropagation();
    }
  }, true);
})();
