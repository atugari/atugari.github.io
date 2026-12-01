(() => {
  'use strict';
  const shapes={
    lantern:['M8 9 Q12 2 16 9 M7 10 L17 10 L19 12 L17.5 13 L17 20 L12 23 L7 20 L6.5 13 L5 12 Z M7 14 L17 14 M8 19 L16 19 M12 14 L10.6 17.6 L12 19 L13.5 17 Z M9 8 L15 8'],
    flame:['M12 2 C14 8 9 9 12 13 C14 12 15 9 15 8 C20 12 21 18 16 21 C11 24 5 20 5 15 C5 10 10 8 12 2 Z','M12 14 Q8 18 12 20 Q15 19 12 14 Z'],
    spark:['M12 2 Q13 9 21 12 Q14 13 12 22 Q10 14 3 12 Q10 9 12 2 Z'],
    sound:['M3 10 L7 10 L12 5 L12 20 L7 15 L3 15 Z M16 8 Q21 12 16 17 M18.5 4 Q26 12 18.5 20'],
    mute:['M3 10 L7 10 L12 5 L12 20 L7 15 L3 15 Z M16 9 L22 16 M22 9 L16 16'],
    settings:['M10 3 L14 3 L14.8 6 L17 7 L20 6.5 L22 10 L19.6 12 L19.5 14 L21 16.7 L18.5 19.7 L15.7 18.7 L13.8 20 L13 22 L9 21 L8.8 18.7 L6.3 17.8 L4 18.3 L2.5 14.6 L4.6 12.7 L4.9 10.6 L3.7 8.4 L6.5 5.5 L8.8 6.4 Z M15.7 12.3 A3.7 3.7 0 1 1 8.3 12.3 A3.7 3.7 0 1 1 15.7 12.3'],
    sword:['M5 20 L8 17 M6 13 L11 18 M8.6 15.6 L17.2 4.2 L22 2 L20.8 7.6 L10 17 M11 14 L19 5 M3 21 L4.7 19.5 L6 21 L4.7 22.4 Z'],
    book:['M2.8 5.5 Q7 3.4 12 6 Q17 3.4 21.2 5.5 L21.2 19 Q16 17.1 12 20 Q8 17.1 2.8 19 Z M12 6 L12 20 M5.5 9 Q8.6 8.5 10 9.5 M15 9.5 Q17.6 8.5 19 9'],
    bag:['M8 6 L9.4 3.5 L14.7 3.5 L16 6 M6.5 7.5 L17.5 7.5 Q20 9 20 12 L20 20 Q13 23 4 20 L4 12 Q4.5 9 6.5 7.5 Z M4 12 Q11.5 16.5 20 12 M10 13.5 L14 13.5 L14 16.5 L10 16.5 Z M7.2 17.2 L7.2 20 M17 17.2 L17 20'],
    party:['M14 8 A3.3 3.3 0 1 1 7.4 8 A3.3 3.3 0 1 1 14 8 M3 20 Q3 14 8.5 13.5 L13 13.5 Q18 14 18 20 Z M16 5.8 Q20 5.2 20.5 9 Q20.5 11.5 18 12 M18 14 Q22 15 22 19.5'],
    crown:['M2.7 7 L8.3 12 L12 4 L15.8 12 L21.2 7 L19 18 L5 18 Z M5.5 21 L18.5 21 M10.5 15 L12 13.4 L13.5 15 L12 16.5 Z'],
    cloud:['M7.4 18.5 H6 Q2.4 18 2.4 14 Q2.5 10 6.6 9.8 Q7 4.3 12.3 4.8 Q16.8 4.5 18.2 9 Q21.7 9.5 22 13.4 Q22 17.5 18 18.5 H16.8 M12 21 V12 M8.8 15.1 L12 12 L15.2 15.1'],
    pause:['M7 5.5 L9 5.5 L9 18.5 L7 18.5 Z M15 5.5 L17 5.5 L17 18.5 L15 18.5 Z'],close:['M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5'],
    gate:['M3.3 20.7 L20.7 20.7 M5.5 18.2 V9.5 Q7 4.5 12 2.8 Q17.1 4.5 18.5 9.5 V18.2 M9 17.8 V10 Q10 7.5 12 6 Q14.4 7.5 15 10 V17.8 M8 18 L16 18 M7 20 L17 20'],
    flare:['M12 2 L13.5 6.2 L16.7 4.8 L16.1 8.3 L21.3 8 L18.6 11.7 L22 14.3 L17.4 15.1 L18 20 L14.1 17.7 L11.6 22 L10.5 17.7 L6.2 19.6 L7.3 15.7 L2.6 14.5 L6.5 11.6 L3.5 8.3 L8.1 8.5 L8.3 4.4 L10.7 6.4 Z M13.8 9 L10.7 12.1 L13 12.1 L10.5 15.3'],
    lance:['M2.7 20.3 L17 5.9 L21 3 L18.5 8.3 Z M10.5 20.5 L19.6 11.4 M3.5 13.2 L12 4.7'],
    ward:['M12 2.5 Q16 6 20.5 6.1 L19.1 14 Q17.8 18.9 12 22 Q6 18.9 4.9 14 L3.5 6.1 Q8.4 6 12 2.5 Z M11 8 L13.2 8 L13.2 11 L16 11 L16 13.2 L13.2 13.2 L13.2 16 L11 16 L11 13.2 L8.2 13.2 L8.2 11 L11 11 Z'],
    dash:['M3 10 L8.5 10 M2 14 L7 14 M5 18 L8.8 18 M9 15 L15 5 L15.5 10 L22 9 L13.3 20 L13.2 14 Z'],
    armor:['M7 3 L9 5 L15 5 L17 3 L22 7 L20 12 L17.2 10.4 L18 20 L12 22 L6 20 L6.8 10.4 L4 12 L2 7 Z M8.5 7 L12 10 L15.5 7 M9 12 L12 14 L15 12 M9.5 16 L12 18 L14.5 16'],
    charm:['M4 3 Q4 11 10 13 M20 3 Q20 11 14 13 M12 10 L17 15 L12 22 L7 15 Z M12 13.7 L14 15.8 L12 18.7 L10 15.8 Z']
  };
  shapes.weapon=shapes.sword;shapes.slash=shapes.sword;
  const paths=new Map(Object.entries(shapes).map(([k,v])=>[k,v.map(s=>new Path2D(s))]));
  function icons(root){
    for(const el of root.querySelectorAll('i[data-ico]:not([data-drawn])')){
      const name=el.dataset.ico,parts=paths.get(name);if(!parts)continue;el.dataset.drawn='1';el.setAttribute('aria-hidden','true');
      const c=document.createElement('canvas');c.width=c.height=64;el.append(c);const x=c.getContext('2d');x.scale(64/24,64/24);
      x.strokeStyle=getComputedStyle(el).color;x.lineWidth=['flare','bag'].includes(name)?1.35:1.65;x.lineCap='round';x.lineJoin='round';for(const p of parts)x.stroke(p);
    }
  }
  globalThis.LanternArt=Object.assign({},globalThis.LanternField||{},{icons});
})();
