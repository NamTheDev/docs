const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

test('documentation navigation, cross-links, responsive layout and stock Bootstrap theme', async () => {
  const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.md':'text/plain','.svg':'image/svg+xml'};
  const server = http.createServer(async(req,res)=>{
    try {
      const pathname = new URL(req.url,'http://localhost').pathname;
      const file = path.resolve('.'+(pathname==='/'?'/index.html':pathname));
      if(!file.startsWith(process.cwd()+path.sep)){res.writeHead(403).end();return;}
      res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
      res.end(await fs.readFile(file));
    } catch {res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch();
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    await page.route('https://cdn.jsdelivr.net/**',route=>route.fulfill({path:route.request().url().includes('/marked@')?'node_modules/marked/lib/marked.umd.js':'node_modules/dompurify/dist/purify.min.js',contentType:'application/javascript'}));
    const url='http://127.0.0.1:'+server.address().port;
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.goto(url);
    assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'assets/favicon.svg');
    const favicon = await page.request.get(url+'/assets/favicon.svg');
    assert.equal(favicon.status(),200);
    assert.match(favicon.headers()['content-type'],/image\/svg\+xml/);
    assert.match(await favicon.text(),/<svg\b/);
    await page.locator('#article h1').filter({hasText:'Documentation'}).waitFor();
    assert.equal(await page.locator('#page-nav > a').count(),7);
    assert.equal(await page.locator('#page-nav details').count(),0);
    assert.equal(await page.locator('.brand-name').evaluate(e=>e.tagName),'SPAN');
    assert.equal(await page.locator('a.brand-name').count(),0);
    assert.equal(await page.locator('.marquee-toggle').count(),0);
    const ticker = page.locator('.header-links');
    const original = ticker.locator('.marquee-group:not([aria-hidden])');
    assert.equal(await original.locator("a").count(),9);
    assert.equal(await original.locator("a[href$=NamBot]").count(),1);
    assert.equal(await page.locator("a[href*=clipboard]").count(),0);
    // Check spacing, clipping and sustained movement at the reported wide viewport,
    // plus a viewport larger than one complete set of links.
    for (const width of [1440, 1920, 2560, 900, 390]) {
      await page.setViewportSize({width,height:900});
      await page.mouse.move(0,899);
      await page.waitForFunction(()=>{
        const n=document.querySelector('.header-links'), g=n.querySelector('.marquee-group:not([aria-hidden])');
        return n.scrollWidth-n.clientWidth >= Math.round(g.getBoundingClientRect().width)-1;
      });
      const geometry=await ticker.evaluate(n=>{
        const g=n.querySelector('.marquee-group:not([aria-hidden])'), items=[...g.children];
        const brand=document.querySelector('.brand-name').getBoundingClientRect();
        const box=n.getBoundingClientRect();
        return {
          gap:Math.min(...items.slice(1).map((item,i)=>item.getBoundingClientRect().left-items[i].getBoundingClientRect().right)),
          endGap:parseFloat(getComputedStyle(g).paddingRight),
          clipped:box.right<=innerWidth && (box.left>=brand.right || (innerWidth<=420 && box.top>=brand.bottom-1)) && getComputedStyle(n).overflowX==='auto',
          noOverflow:document.documentElement.scrollWidth<=innerWidth+1
        };
      });
      assert.ok(geometry.gap>=8 && geometry.endGap>=8,JSON.stringify(geometry));
      assert.ok(geometry.clipped && geometry.noOverflow,JSON.stringify(geometry));
      for (let sample=0; sample<2; sample++) {
        const before=await ticker.evaluate(n=>({x:n.scrollLeft,cycle:n.querySelector('.marquee-group:not([aria-hidden])').getBoundingClientRect().width}));
        await page.waitForFunction(({x,cycle})=>{
          const n=document.querySelector('.header-links'), delta=((n.scrollLeft-x)%cycle+cycle)%cycle;
          return delta>=18 && delta<120;
        },before,{timeout:4000});
      }
    }
    await page.setViewportSize({width:1440,height:900});
    await ticker.hover();
    const cycle=await ticker.evaluate(n=>n.querySelector('.marquee-group:not([aria-hidden])').getBoundingClientRect().width);
    await ticker.evaluate((n,w)=>{n.scrollLeft=w+120;},cycle);
    assert.equal(await ticker.evaluate(n=>getComputedStyle(n).touchAction),'auto');
    assert.equal(await ticker.evaluate(n=>n.dispatchEvent(new WheelEvent('wheel',{deltaY:40,bubbles:true,cancelable:true}))),true);
    for (const delta of [-40,65]) {
      const before=await ticker.evaluate(n=>n.scrollLeft);
      await page.mouse.wheel(delta,0);
      await page.waitForFunction(({before,delta})=>Math.sign(delta)*(document.querySelector('.header-links').scrollLeft-before)>12,{before,delta},{timeout:3000});
    }
    const held=await ticker.evaluate(n=>n.scrollLeft);
    await page.waitForTimeout(220);
    assert.equal(await ticker.evaluate(n=>n.scrollLeft),held);
    await page.mouse.move(0,899);
    await page.waitForFunction(({x,w})=>((document.querySelector('.header-links').scrollLeft-x)%w+w)%w>12,{x:held,w:cycle},{timeout:3000});
    const fullscreen = () => page.evaluate(()=>{
      const main=document.querySelector('main').getBoundingClientRect();
      const workspace=document.querySelector('#workspace').getBoundingClientRect();
      return Math.abs(workspace.bottom-innerHeight)<=1 && main.bottom<=workspace.bottom+1 &&
        document.documentElement.scrollHeight<=innerHeight+1 && document.documentElement.scrollWidth<=innerWidth+1;
    });
    assert.equal(await fullscreen(),true);
    assert.equal(await page.locator('main').evaluate(e=>getComputedStyle(e).overflowY),'auto');
    assert.equal(await page.locator('#sidebar').evaluate(e=>getComputedStyle(e).overflowY),'auto');
    assert.equal(await page.locator('#menu-toggle').isVisible(),false);
    await page.setViewportSize({width:1920,height:1080});
    assert.equal(await fullscreen(),true);
    assert.equal(await page.locator('main').evaluate(e=>e.clientWidth>1200),true);
    await page.setViewportSize({width:1440,height:900});
    assert.equal(await page.locator('meta[name="color-scheme"]').count(),1);
    assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).colorScheme),'dark');
    assert.equal(await page.locator('meta[name="color-scheme"]').getAttribute('content'),'dark');
    assert.equal(await page.locator('meta[name="darkreader-lock"]').count(),1);
    assert.notEqual(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
    assert.equal(await page.locator('link[href*=config]').count(),0);
    await page.locator('#article').getByRole('link',{name:'keep',exact:true}).click();
    await page.locator('#article h1').filter({hasText:'keep'}).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('page'),'keep-readme');
    for (const id of ['installation','usage','architecture-and-development','verification']) {
      assert.equal(await page.locator('#article h2[id="'+id+'"]').count(),1);
    }
    await page.goto(url+'/?page=keep-usage');
    await page.locator('#article h2#usage').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('page'),'keep-readme');
    assert.equal(new URL(page.url()).hash,'#usage');
    assert.equal(await page.locator('#page-nav [aria-current="page"]').innerText(),'keep');
    assert.match(await page.locator('#article').innerText(), /Create a workspace/);
    assert.equal(await page.locator('#theme-toggle').count(),0);
    await page.evaluate(()=>localStorage.setItem('namthedev-docs-theme','light'));
    await page.reload();
    await page.locator('#article h1').waitFor();
    assert.equal(await page.locator('html').getAttribute('data-bs-theme'),'dark');
    assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).colorScheme),'dark');
    assert.equal(await page.locator('#outline').isVisible(),true);
    assert.ok(await page.locator('#outline-links a').count()>0);
    await page.setViewportSize({width:390,height:844});
    assert.equal(await fullscreen(),true);
    await page.locator('#sidebar').waitFor({state:'hidden'});
    await page.locator('#outline').waitFor({state:'hidden'});
    await page.locator('#mobile-toc').waitFor({state:'visible'});
    await page.locator('#menu-toggle').waitFor({state:'visible'});
    await page.locator('#menu-toggle').click();
    await page.locator('#sidebar').waitFor({state:'visible'});
    assert.equal(await page.locator('#page-filter').count(),0);
    await page.locator('#page-nav').getByRole('link',{name:'NamBot',exact:true}).click();
    await page.locator('#article h1').filter({hasText:'NamBot'}).waitFor();
    assert.equal(await page.locator('#article h2#permissions').count(),1);
    assert.match(await page.locator('#article').innerText(), /only the requesting user/);
    assert.equal(await page.locator('#sidebar').isVisible(),false);
    assert.equal(await fullscreen(),true);
    await page.locator('#menu-toggle').click();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ticker.evaluate(n=>{n.scrollLeft=n.querySelector('.marquee-group:not([aria-hidden])').getBoundingClientRect().width+100;});
    const beforeTouch=await ticker.evaluate(n=>n.scrollLeft);
    const frame=await ticker.boundingBox();
    const x=Math.round(frame.x+frame.width*.72),y=Math.round(frame.y+frame.height*.5);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for (const move of [20,45,75,105]) {
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-move,y}]});
      await page.waitForTimeout(30);
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForFunction(before=>document.querySelector('.header-links').scrollLeft>before+30,beforeTouch,{timeout:3000});
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false});
    await cdp.detach();
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>{
      const n=document.querySelector('.header-links'),g=n.querySelector('.marquee-group:not([aria-hidden])');
      return n.scrollWidth<=n.clientWidth+1&&n.scrollLeft===0&&g.lastElementChild.getBoundingClientRect().top>g.firstElementChild.getBoundingClientRect().top;
    });
    assert.equal(await ticker.locator('.marquee-group[aria-hidden="true"]:visible').count(),0);
    await ticker.locator('.marquee-group:not([aria-hidden]) a').last().focus();
    assert.equal(await ticker.evaluate(n=>{
      const box=n.getBoundingClientRect(),a=document.activeElement.getBoundingClientRect();
      return a.left>=box.left-1&&a.right<=box.right+1;
    }),true);
    await ticker.hover();
    await page.mouse.wheel(80,0);
    await page.waitForTimeout(160);
    assert.equal(await ticker.evaluate(n=>n.scrollLeft),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    for(const [path,expected] of [
      ['**/pages/HOME.md','Unable to load this document.'],
      ['**/manifest.json','Unable to load documentation index.'],
    ]) {
      await page.route(path,route=>route.fulfill({status:503,body:'fixture failure'}));
      await page.goto(url);
      const alert=page.getByRole('alert');
      await alert.waitFor();
      assert.ok((await alert.textContent()).includes(expected));
      assert.equal(await alert.evaluate(e=>getComputedStyle(e).color===(()=>{
        const p=document.body.appendChild(document.createElement('span'));
        p.style.color='var(--bs-danger-fg-emphasis)';
        const color=getComputedStyle(p).color;p.remove();return color;
      })()),true);
      if (path.includes('HOME.md')) {
        const fallback=alert.getByRole('link',{name:'Read on GitHub'});
        assert.ok((await fallback.getAttribute('href')).startsWith('https://github.com/NamTheDev/docs/'));
        assert.notEqual(await fallback.evaluate(e=>getComputedStyle(e).color),await alert.evaluate(e=>getComputedStyle(e).color));
      }
      await page.unroute(path);
    }
  } finally {
    await browser?.close();
    await new Promise(resolve=>server.close(resolve));
  }
});
