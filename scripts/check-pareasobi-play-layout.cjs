// Open the assembled pages and exercise real controls. No live ads, scores or
// external services. Check the board inside its own panel as well as the page.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const origin = 'https://pareasobi.com';

module.exports = async function checkPlayLayout(browser, root) {
  async function play(slug, width, height, test) {
    const page = await browser.newPage({viewport:{width,height}, isMobile:true,
      hasTouch:true, locale:'ja-JP', serviceWorkers:'block'});
    page.setDefaultTimeout(9000);
    const problems = [];
    page.on('pageerror', err => problems.push(err.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'pagead2.googlesyndication.com') problems.push('ad request during play');
      if (url.origin !== origin || route.request().method() !== 'GET') return route.abort();
      const file = path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(root + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return route.abort();
      return route.fulfill({path:file});
    });
    try {
      await page.goto(origin+'/'+slug+'/', {waitUntil:'load'});
      await test(page);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1), 'page overflow');
      assert.deepEqual(problems, []);
    } catch (err) { throw Error(slug+' '+width+'x'+height+' '+err.message); }
    finally { await page.close(); }
  }

  for (const [width,height] of [[320,568],[667,375]]) {
    await play('sokoban', width, height, async page => {
      async function aligned() {
        await page.waitForFunction(()=>{
          const tiles = [...document.querySelectorAll('#board .tile')].map(t=>t.getBoundingClientRect());
          const actors = [...document.querySelectorAll('#board .actor')];
          return tiles.length === 49 && actors.length === 3 && actors.every(a=>{
            const b=a.getBoundingClientRect();
            return b.width>12 && tiles.some(t=>['x','y','width','height'].every(k=>Math.abs(b[k]-t[k])<1));
          });
        });
      }
      await aligned();
      await page.locator('#board .actor, #board .goal').evaluateAll(nodes=>Promise.all(nodes.map(n=>{
        const image=new Image();
        image.src=getComputedStyle(n).backgroundImage.match(/^url\(["']?([^"')]+)/)[1];
        return image.decode();
      })));
      // Walk around the lower crate, then push left twice as described on /kuuki/.
      for (const dir of 'RRRRDLL') await page.tap('[data-dir='+dir+']');
      await aligned();
      assert.equal(await page.textContent('#moves'), '7');
      assert.equal(await page.locator('#board .actor.done').count(),1);
      await page.tap('#undo');
      await aligned();
      assert.equal(await page.locator('#board .actor.done').count(),0);
    });
  }
  await play('puzzles/shirupure',667,375,async page=>{
    const game=page.frameLocator('#game');
    await game.getByText('練習からはじめる').first().tap();
    const board=game.locator('.board');
    await board.waitFor({state:'visible'});
    await game.locator('[data-edge="1-2"]').tap();
    assert.equal(await board.locator('.cell').count(),12);
    // Measure after the first move has redrawn the board. Scrolling the
    // outer document should move the frame, not rescale the puzzle.
    const width = async()=>board.evaluate(async el=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return document.querySelector('.board').getBoundingClientRect().width;
    });
    const initial=await width();
    assert.ok(initial>180,'small practice board '+initial);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await game.locator('body').evaluate(()=>window.NPShiruFit.refresh());
    const scrolled=await width();
    assert.ok(scrolled>180 && Math.abs(initial-scrolled)<12,'board changed with page scroll '+initial+' to '+scrolled);
    assert.equal(await page.locator('pare-controls').count(),1);
    assert.equal(await game.locator('pare-controls').count(),0);
  });
  for (const slug of ['pong','mole','simon']) {
    await play(slug,320,568,async page=>{
      await page.tap('#start');
      const choice=page.locator('main.k-table select:disabled').first();
      await choice.waitFor({state:'visible'});
      assert.ok(await choice.evaluate(el=>{
        const s=getComputedStyle(el), ctx=document.createElement('canvas').getContext('2d');
        ctx.font=s.fontSize+' '+s.fontFamily;
        const label=el.selectedOptions[0].textContent.trim();
        return label && s.appearance==='none' && s.opacity!=='0' &&
          ctx.measureText(label).width <= el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+1;
      }),'clipped difficulty');
    });
  }
  for (const slug of ['creek','hidoku','takuzu']) {
    await play('puzzles/'+slug,320,568,async page=>{
      await page.locator('.lv-btn:visible:enabled').first().tap();
      const panel=page.locator('.boardwrap');
      await panel.waitFor({state:'visible'});
      const fits=()=>panel.evaluate(el=>{
        const bounds=el.getBoundingClientRect();
        return el.scrollWidth<=el.clientWidth+1 && [...el.querySelectorAll('#board,.vertex')].every(n=>{
          const r=n.getBoundingClientRect();
          return r.width>0 && r.left>=bounds.left-1 && r.right<=bounds.right+1;
        });
      });
      assert.ok(await fits(),'clipped clues');
      await panel.locator('button:enabled').last().tap();
      await page.tap('#zoom');
      assert.ok(await panel.evaluate(el=>el.scrollWidth>el.clientWidth),'zoom did not enlarge board');
      await page.tap('#zoom');
      assert.ok(await fits(),'board did not fit after zoom');
    });
  }
  await play('puzzle-books/kakuro',360,780,async page=>{
    await page.locator('.combo-btn:visible').first().tap();
    // Select a real two-direction example even if the daily order changes.
    const separated = await page.evaluate(()=>{
      const index=items.findIndex(({p})=>new Set(p.sums.map(h=>h.cell)).size<p.sums.length);
      if (index<0) return false;
      const picker=document.getElementById('question');
      picker.replaceChildren(new Option('1',index));
      openGame();
      const clues=[...document.querySelectorAll('#board text[data-clue]')];
      const rows=new Map();
      if (clues.length!==items[index].p.sums.length) return false;
      for(const node of clues) {
        const x=Number(node.getAttribute('x')), y=Number(node.getAttribute('y'));
        const key=Math.floor(x)+','+Math.floor(y);
        if (!node.textContent.trim() || node.getAttribute('fill')!=='#fff') return false;
        if (rows.has(key) && Math.abs(rows.get(key)-y)<.45) return false;
        rows.set(key,y);
      }
      return rows.size<clues.length;
    });
    assert.ok(separated,'horizontal and vertical clues must be readable separately');
  });
  await play('puzzles/crossword',360,780,async page=>{
    await page.tap('#small-crossword');
    const cell=page.locator('table.cw input').first();
    await cell.tap();
    await page.keyboard.insertText('あ');
    assert.equal(await cell.inputValue(),'ア');
  });
  for (const slug of ['futoshiki','honey-islands','ringring']) {
    await play('puzzles/'+slug,360,780,async page=>{
      await page.locator('.lv-btn:visible:enabled').first().tap();
      const cell=page.locator('#board [role="button"][tabindex="0"]').first();
      await cell.waitFor({state:'visible'});
      if (slug==='ringring') {
        assert.ok(await page.evaluate(()=>p.blocked.length>0 && p.blocked.every(i=>!active[i])
          && document.querySelectorAll('#board [role="button"]').length===p.width*p.height-p.blocked.length),
          'black squares must not accept line input');
      }
      await cell.focus();
      const label=await cell.getAttribute('aria-label');
      await page.keyboard.press('Enter');
      await page.waitForFunction(label=>document.activeElement?.getAttribute('aria-label')===label,label);
      assert.ok(await cell.evaluate(el=>{
        const shape=el.querySelector('rect,polygon')||el;
        const style=getComputedStyle(shape);
        return getComputedStyle(el).outlineStyle==='none' &&
          style.vectorEffect==='non-scaling-stroke' && parseFloat(style.strokeWidth)<=3;
      }),'focus should frame just the selected cell');
      await page.tap('#undo');
    });
  }
  await play('puzzles/curve-data',360,780,async page=>{
    await page.locator('.lv-btn:visible:enabled').first().tap();
    await page.locator('#board [data-shape]').first().waitFor({state:'visible'});
    assert.ok(await page.evaluate(()=>{
      const figures=[...document.querySelectorAll('#board [data-shape]')];
      return figures.length===p.clues.length && figures.every(el=>{
        const box=el.getBBox();
        return el.querySelector('line') && box.width<.5 && box.height<.5;
      });
    }),'example must fit in its own corner');
    await page.locator('#tools button').nth(6).tap();
    await page.locator('#board [role="button"]').first().tap();
    assert.equal(await page.locator('#board [data-path] line').count(),2);
    await page.tap('#undo');
    assert.equal(await page.locator('#board [data-path]').count(),0);
  });
  // Width alone cannot tell whether a short screen shows both the game and
  // the direction buttons without moving the page between inputs.
  await play('tile-atelier',667,375,async page=>{
    await page.locator('button:has-text("見本を遊ぶ")').first().tap();
    await page.locator('#game').waitFor({state:'visible'});
    for (const [width,height] of [[667,375],[320,568],[568,320]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>window.scrollTo(0,0));
      const fits = await page.evaluate(()=>{
        const canvas=document.querySelector('#game').getBoundingClientRect();
        const keys=[...document.querySelectorAll('.playbox [data-input]')];
        const inside=r=>r.top>=0 && r.left>=0 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1;
        return inside(canvas) && canvas.width>=235 && canvas.height>=150 &&
          keys.length===6 && keys.every(key=>{
            const r=key.getBoundingClientRect();
            return inside(r) && r.width>=43 && r.height>=43 &&
              (r.top>=canvas.bottom || r.left>=canvas.right);
          });
      });
      assert.ok(fits,'preview and buttons at '+width+'x'+height);
    }
    await page.tap('[data-input="b"]');
    assert.match(await page.innerText('#caption'),/^持ち物/);
    await page.tap('[data-play-back]');
    await page.locator('button:has-text("見本を遊ぶ")').first().waitFor({state:'visible'});
  });
  // Width of the document alone misses both overflow:hidden and transform:scale().
  for (const slug of ['puzzles/slant','puzzles/cross-wall','puzzles/polyominous',
                      'maze-books/timed','maze-books/number','maze-books/dots']) {
    await play(slug,320,568,async page=>{
      const maze=slug.startsWith('maze-books/');
      await page.locator('.lv-btn:visible:enabled').last().tap();
      await page.locator('#play-title').waitFor({state:'visible'});
      if(maze) await page.selectOption('#qJump','99');
      async function checkHeader() {
        const fits=await page.evaluate(()=>{
          const head=document.querySelector('#view-play .play-head').getBoundingClientRect();
          return ['play-title','play-count'].every(id=>{
            const el=document.getElementById(id), r=el.getBoundingClientRect();
            return el.textContent.trim() && r.height>=15 && r.width>0 &&
              r.left>=head.left-1 && r.right<=head.right+1 &&
              r.top>=head.top-1 && r.bottom<=head.bottom+1 &&
              el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1;
          });
        });
        assert.ok(fits,'title or progress clipped');
        if(maze) {
          assert.match(await page.innerText('#play-count'),/^100問目/);
          const picker=await page.locator('#qJump').boundingBox();
          assert.ok(picker && picker.height>=43 && picker.width>=75,'scaled picker');
          const board=await page.locator('#board').boundingBox();
          assert.ok(board && board.height>180 && board.y>=0 &&
            board.y+board.height<=page.viewportSize().height+1,'maze outside screen');
        }
      }
      await checkHeader();
      if(maze) {
        if(slug!=='maze-books/timed'){
          await page.selectOption('#zoom','6');
          assert.match(await page.innerText('#state'),/今は1。次は2へ/);
          const board=page.locator('#board'), start=await board.getAttribute('data-position');
          for(const key of ['ArrowDown','ArrowRight','ArrowUp','ArrowLeft']){
            await board.press(key);
            if(await board.getAttribute('data-position')!==start)break;
          }
          assert.match(await page.innerText('#state'),/今は2。次は3へ/);
          await page.tap('#undo');
          assert.equal(await board.getAttribute('data-position'),start);
          await page.selectOption('#zoom','1');
        }
        await page.setViewportSize({width:667,height:375});
        await page.evaluate(()=>window.scrollTo(0,0));
        await checkHeader();
      }
      await page.tap('#top-link');
      await page.locator('#view-title').waitFor({state:'visible'});
      assert.equal(await page.locator('body > .pare-pair').count(),1);
    });
  }
  await play('maze-lab',360,780,async page=>{
    for(const [index,steps] of [2,4,2,14].entries()){
      await page.locator('#choices button').nth(index).tap();
      for(let left=steps;left>0;left--){
        const before=await page.innerText('#status');
        await page.tap('#suggest');
        const text=await page.innerText('#direction');
        assert.ok(text.includes('最短'+left+'手'),text);
        assert.equal(await page.innerText('#status'),before,'hint moved the player');
        await page.locator('#pad button[aria-label="'+text[0]+'"]').tap();
        assert.ok(await page.isHidden('#direction'));
      }
      assert.match(await page.innerText('#status'),/クリア！最短です/);
      assert.equal(await page.locator('#board .here.goal').count(),1);
    }
  });
  console.log('Checked game boards, moves, zoom and locked difficulty labels offline.');
};
