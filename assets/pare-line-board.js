// Shared screen and print geometry for Curve Data and Ringring.
// One board unit is one cell. Bits 1, 2, 4 and 8 point up, right, down and left.
window.PareLineBoard = (() => {
  const steps = [[0,-1],[1,0],[0,1],[-1,0]];
  const directions = ['上','右','下','左'];
  function describe(mask) {
    return directions.filter((_,d)=>mask & (1<<d)).join('・') || '空白';
  }
  function arms(add, parent, mask, x, y, radius, width, color) {
    steps.forEach(([dx,dy],d)=>{
      if (!(mask & (1<<d))) return;
      add('line',{x1:x,y1:y,x2:x+dx*radius,y2:y+dy*radius,stroke:color,
        'stroke-width':width,'stroke-linecap':'round'},parent);
    });
  }
  function clue(add, board, x, y, shape) {
    const group=add('g',{'data-shape':'','pointer-events':'none'},board);
    // Keep the example inside the top-left quadrant, clear of all four arms.
    const cx=x+.24, cy=y+.24;
    const unit=.285/Math.max(1,shape.width-1,shape.height-1);
    add('rect',{x:x+.035,y:y+.035,width:.41,height:.41,rx:.05,
      fill:'#fff0cf',stroke:'#995b20','stroke-width':.014},group);
    shape.cells.forEach((bits,i)=>{
      const px=cx+(i%shape.width-(shape.width-1)/2)*unit;
      const py=cy+(Math.floor(i/shape.width)-(shape.height-1)/2)*unit;
      arms(add,group,bits,px,py,unit/2,.044,'#672806');
      if (bits && !(bits & (bits-1))) add('circle',{cx:px,cy:py,r:.029,fill:'#672806'},group);
    });
  }
  function draw(add,board,p,active,input,edit) {
    const {width:w,height:h}=p;
    board.replaceChildren();
    board.setAttribute('viewBox',[-.06,-.06,w+.12,h+.12].join(' '));
    const hints=new Map((p.clues||[]).map(o=>[o.cell,o.shape]));
    input.forEach((_,i)=>{
      const x=i%w, y=Math.floor(i/w);
      add('rect',{x,y,width:1,height:1,fill:active[i]?'#fffdf6':'#435950',stroke:'#9ead9e','stroke-width':.018},board);
      if (hints.get(i)) clue(add,board,x,y,hints.get(i));
    });
    // Draw after the grid. Adjacent segments meet at the cell border.
    input.forEach((v,i)=>{
      if (!active[i]) return;
      const x=i%w, y=Math.floor(i/w);
      if (v) {
        const group=add('g',{'data-path':i,'pointer-events':'none'},board);
        arms(add,group,v,x+.5,y+.5,.5,.072,'#00596b');
        if (!(v & (v-1))) add('circle',{cx:x+.5,cy:y+.5,r:.071,fill:'#00596b'},group);
      }
      const hit=add('g',{role:'button',tabindex:0,'aria-label':(y+1)+'行'+(x+1)+'列'+(hints.has(i)?' 見本あり':''),
        'data-cell':i,'aria-description':describe(v)},board);
      add('rect',{x,y,width:1,height:1,fill:'transparent'},hit);
      hit.onclick=()=>edit(i);
      hit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();edit(i)}};
    });
  }
  function tool(add,button,v) {
    button.title=v?'中心から'+describe(v)+'へ線を引く':'消す';
    button.setAttribute('aria-label',button.title);
    if(!v){button.textContent='消す';return}
    const icon=add('svg',{width:25,height:25,viewBox:'0 0 24 24','aria-hidden':'true',
      style:'display:block;margin:auto;pointer-events:none'},button);
    arms(add,icon,v,12,12,10,2.8,'#00596b');
    if (!(v & (v-1))) add('circle',{cx:12,cy:12,r:3,fill:'#00596b'},icon);
  }
  return {draw,tool};
})();
