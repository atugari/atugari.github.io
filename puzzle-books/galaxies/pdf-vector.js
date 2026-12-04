'use strict';
// Local embedded TrueType font. CID values are Unicode code units, mapped to subset glyphs.
function pdfVector(model){
 const F=window.PRINT_FONT;if(!F)throw Error('印刷用フォントを読み込めません。');
 const objects=[],add=s=>{objects.push(s);return objects.length;},binary=s=>atob(s),stream=(data,meta='')=>`<< /Length ${data.length} ${meta} >>\nstream\n${data}\nendstream`;
 const catalog=add(''),pages=add(''),fontFile=add(stream(binary(F.font),`/Filter /FlateDecode /Length1 ${F.fontLength}`)),cidMap=add(stream(binary(F.cidMap),'/Filter /FlateDecode'));
 const descriptor=add(`<< /Type /FontDescriptor /FontName /PareasobiNotoSubset /Flags 4 /FontBBox [-1100 -300 3000 1200] /ItalicAngle 0 /Ascent 1160 /Descent -288 /CapHeight 733 /StemV 80 /FontFile2 ${fontFile} 0 R >>`);
 const widths=Object.entries(F.widths).map(([c,w])=>c+' ['+w+']').join(' '),cid=add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /PareasobiNotoSubset /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /CIDToGIDMap ${cidMap} 0 R /DW 1000 /W [${widths}] >>`);
 const cmap=add(stream('/CIDInit /ProcSet findresource begin\n12 dict begin begincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /PareasobiUnicode def /CMapType 2 def\n1 begincodespacerange <0000> <FFFF> endcodespacerange\n1 beginbfrange <0000> <FFFF> <0000> endbfrange\nendcmap CMapName currentdict /CMap defineresource pop end end'));
 const font=add(`<< /Type /Font /Subtype /Type0 /BaseFont /PareasobiNotoSubset /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${cmap} 0 R >>`),kids=[];
 const hex=s=>Array.from(s).map(c=>{let n=c.charCodeAt(0);return n>65535?'003F':n.toString(16).padStart(4,'0');}).join('');
 const color=s=>{if(!s||s==='none'||s==='transparent')return null;if(s==='black')return [0,0,0];if(s==='white')return [1,1,1];let m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);if(m){let v=m[1];if(v.length===3)v=v.split('').map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255);}return [0,0,0];};
 for(const [pageIndex,ops] of model.pages.entries()){const [W,H]=model.pageSizes?.[pageIndex]??[model.W,model.H];let commands='0 G 0 g\n';for(const op of ops){if(op.kind==='text'){for(const c of op.text)if(F.widths[c.charCodeAt(0)]===undefined)throw Error('印刷用フォントに文字がありません: '+c);const size=op.size,yy=H-op.y;let x=op.x;const tw=Array.from(op.text).reduce((v,c)=>v+(F.widths[c.charCodeAt(0)]??1000),0)*size/1000;if(op.align==='middle')x-=tw/2;if(op.align==='end')x-=tw;const rgb=color(op.fill)||[0,0,0];commands+=`${rgb.join(' ')} rg BT /F1 ${size} Tf 1 0 0 1 ${x} ${yy} Tm <${hex(op.text)}> Tj ET\n`;continue;}
 const stroke=color(op.stroke),fill=color(op.fill);if(stroke)commands+=stroke.join(' ')+' RG\n';if(fill)commands+=fill.join(' ')+' rg\n';commands+=(op.width||.5)+' w\n';
 if(op.kind==='rect')commands+=`${op.x} ${H-op.y-op.h} ${op.w} ${op.h} re\n`;
 if(op.kind==='line')commands+=`${op.x1} ${H-op.y1} m ${op.x2} ${H-op.y2} l\n`;
 if(op.kind==='polygon')commands+=op.points.map(([x,y],i)=>`${x} ${H-y} ${i?'l':'m'}`).join(' ')+' h\n';
 if(op.kind==='circle'){let {x,y,r}=op,k=r*.55228475;y=H-y;commands+=`${x+r} ${y} m ${x+r} ${y+k} ${x+k} ${y+r} ${x} ${y+r} c ${x-k} ${y+r} ${x-r} ${y+k} ${x-r} ${y} c ${x-r} ${y-k} ${x-k} ${y-r} ${x} ${y-r} c ${x+k} ${y-r} ${x+r} ${y-k} ${x+r} ${y} c h\n`;}
 commands+=fill&&stroke?'B\n':fill?'f\n':stroke?'S\n':'n\n';}
 const content=add(stream(commands)),page=add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`);kids.push(page);}
 objects[catalog-1]=`<< /Type /Catalog /Pages ${pages} 0 R >>`;objects[pages-1]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.map(k=>k+' 0 R').join(' ')}] >>`;
 let output='%PDF-1.7\n%\xE2\xE3\xCF\xD3\n',offsets=[];objects.forEach((o,i)=>{offsets.push(output.length);output+=`${i+1} 0 obj\n${o}\nendobj\n`;});let start=output.length;output+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Root 1 0 R /Size ${objects.length+1} >>\nstartxref\n${start}\n%%EOF`;
 return Uint8Array.from(output,c=>c.charCodeAt(0)&255);
}
function svgToOps(svg,x,y,W,H){const vb=svg.getAttribute('viewBox').split(/[ ,]+/).map(Number),s=Math.min(W/vb[2],H/vb[3]),ox=x+(W-vb[2]*s)/2-vb[0]*s,oy=y+(H-vb[3]*s)/2-vb[1]*s,ops=[];const num=(e,a,def=0)=>+(e.getAttribute(a)??def),style=(e,a,def)=>e.getAttribute(a)??def;
 for(const e of svg.querySelectorAll('rect,line,text,polygon,circle')){if(e.closest('[role="button"]'))continue;const common={stroke:style(e,'stroke','none'),fill:style(e,'fill',e.tagName==='text'?'#193e35':'none'),width:num(e,'stroke-width',.03)*s};
 if(e.tagName==='rect')ops.push({kind:'rect',x:ox+num(e,'x')*s,y:oy+num(e,'y')*s,w:num(e,'width')*s,h:num(e,'height')*s,...common});
 else if(e.tagName==='line')ops.push({kind:'line',x1:ox+num(e,'x1')*s,y1:oy+num(e,'y1')*s,x2:ox+num(e,'x2')*s,y2:oy+num(e,'y2')*s,...common});
 else if(e.tagName==='text')ops.push({kind:'text',text:e.textContent,x:ox+num(e,'x')*s,y:oy+num(e,'y')*s,size:num(e,'font-size',.35)*s,align:style(e,'text-anchor','start'),fill:style(e,'fill','#193e35')});
 else if(e.tagName==='polygon')ops.push({kind:'polygon',points:e.getAttribute('points').trim().split(/\s+/).map(p=>p.split(',').map(Number)).map(([a,b])=>[ox+a*s,oy+b*s]),...common});
 else ops.push({kind:'circle',x:ox+num(e,'cx')*s,y:oy+num(e,'cy')*s,r:num(e,'r')*s,...common});}
 return {ops,scale:s};}
function opsSvg(model,ops){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');s.setAttribute('viewBox',`0 0 ${model.W} ${model.H}`);s.setAttribute('width',model.W/72*25.4+'mm');s.setAttribute('height',model.H/72*25.4+'mm');
 for(const o of ops){let e=document.createElementNS(ns,o.kind==='text'?'text':o.kind==='line'?'line':o.kind==='polygon'?'polygon':o.kind==='circle'?'circle':'rect');const put=(k,v)=>e.setAttribute(k,v);if(o.kind==='text'){put('x',o.x);put('y',o.y);put('font-size',o.size);put('text-anchor',o.align||'start');put('font-family','sans-serif');e.textContent=o.text;}else if(o.kind==='line'){for(const k of ['x1','y1','x2','y2'])put(k,o[k]);}else if(o.kind==='polygon')put('points',o.points.map(p=>p.join(',')).join(' '));else if(o.kind==='circle'){put('cx',o.x);put('cy',o.y);put('r',o.r);}else{put('x',o.x);put('y',o.y);put('width',o.w);put('height',o.h);}put('fill',o.fill||'none');put('stroke',o.stroke||'none');put('stroke-width',o.width||.5);s.append(e);}return s;}
