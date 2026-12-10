(() => {
  'use strict';

  const dayLength = 86_400_000;
  // Leave room for alternate seeds when a generated maze is unsuitable.
  const seedsPerDay = 1000;
  const alternateStride = 128;
  const seedPrefix = 'mzapp1:';
  const tokyoDate = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  function dayNumber(date) {
    return Date.UTC(+date.slice(0, 4), +date.slice(4, 6) - 1, +date.slice(6, 8)) / dayLength;
  }

  function open(batch, now = new Date()) {
    const date = tokyoDate.format(now).replaceAll('-', '');
    const offset = Math.max(0, dayNumber(date) - dayNumber(batch.date)) * seedsPerDay;
    return {
      date,
      seedsFor(shape, size, level) {
        return (batch.combos[[shape, size, level].join('|')] || [])
          .map(seed => seedPrefix + (seed + offset));
      },
      make(seed, generate) {
        if (!offset) return { seed, puzzle: generate(seed) };

        const number = Number(seed.slice(seedPrefix.length));
        for (let attempt = 0; attempt < 3; attempt++) {
          const candidate = seedPrefix + (number + attempt * alternateStride);
          try {
            return { seed: candidate, puzzle: generate(candidate) };
          } catch {
            // Some shapes, particularly ice mazes, reject unsuitable seeds.
          }
        }

        // The original bank was checked before publication and stays playable.
        const fallback = seedPrefix + (number - offset);
        return { seed: fallback, puzzle: generate(fallback) };
      },
    };
  }

  window.MazeBookDaily = { open };
})();
