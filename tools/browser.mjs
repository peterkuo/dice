// Optional desktop acceptance tests. Use a running preview and a clean browser profile.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const preview=process.argv[2] || 'http://127.0.0.1:4173/';
// Exercise browser capability and permission outcomes without relying on
// desktop Edge to physically lock a screen or supply accelerometer samples.
async function testPortrait(context) {
  for (const device of ['iPhone','iPad','Android']) {
    const p=await context.newPage();
    p.setDefaultTimeout(8000);
    const errors=[];
    p.on('pageerror',error=>errors.push(error.message));
    await p.addInitScript(device=>{
      Object.defineProperty(navigator,'userAgent',{value:device==='iPad'?'Macintosh':device});
      Object.defineProperty(navigator,'platform',{value:device==='iPad'?'MacIntel':device});
      Object.defineProperty(navigator,'maxTouchPoints',{value:5});
      window.calls=[];
      DeviceMotionEvent.requestPermission=async()=>'granted';
      screen.orientation.unlock=()=>calls.push('unlock');
      screen.orientation.lock=device==='iPhone' ? undefined : async mode=>{
        calls.push(mode);
        throw new DOMException('Denied','SecurityError');
      };
    },device);
    await p.goto(preview);
    const control=p.locator('#motion');
    const sample=()=>p.evaluate(()=>dispatchEvent(new DeviceMotionEvent('devicemotion',{
      accelerationIncludingGravity:{x:0,y:9.81,z:0},acceleration:{x:0,y:0,z:0}
    })));
    const log=()=>p.evaluate(()=>calls);
    const box=await control.boundingBox();
    await control.tap();
    assert.equal(await control.innerText(),'等待感應中…');
    await sample();
    assert.equal(await control.getAttribute('data-state'),'active');
    assert.equal(await control.innerText(),device==='Android' ?
      '請先直立拿好，關閉螢幕自動旋轉。' : '請先直立拿好，在控制中心鎖定直向。');
    assert.deepEqual(await log(),device==='iPhone'?[]:['portrait-primary']);
    assert.deepEqual(await control.boundingBox(),box);
    assert.ok(await p.locator('#cup').isDisabled());
    if (device==='iPhone') {
      await p.waitForTimeout(3200);
      await sample();
      assert.match(await control.innerText(),/控制中心/);
      await p.waitForFunction(()=>motion.textContent===labels.active);
      assert.deepEqual(await control.boundingBox(),box);
      await p.tap('#help');
      assert.match(await p.locator('[data-text="lockGuide"]').innerText(),/控制中心.*Android.*快速設定/);
      await p.tap('#close');
      await p.waitForFunction(()=>motionState==='waiting');
      await sample();
      assert.equal(await control.innerText(),'感應已啟用');
    }
    await control.tap();
    assert.equal(await control.getAttribute('data-state'),'enable');
    assert.ok(await p.locator('#cup').isEnabled());

    if (device==='Android') {
      await p.evaluate(()=>{
        window.calls=[];
        screen.orientation.lock=async mode=>{calls.push(mode)};
        window.hiddenForTest=value=>{
          Object.defineProperty(document,'hidden',{configurable:true,value});
          document.dispatchEvent(new Event('visibilitychange'));
        };
      });
      await control.tap();
      await sample();
      assert.equal(await control.innerText(),'感應已啟用');
      await p.evaluate(()=>hiddenForTest(true));
      assert.deepEqual(await log(),['portrait-primary','unlock']);
      await p.evaluate(()=>hiddenForTest(false));
      await sample();
      await control.tap();
      assert.deepEqual(await log(),['portrait-primary','unlock','portrait-primary','unlock']);

      await p.evaluate(()=>{
        window.calls=[];
        screen.orientation.lock=()=>new Promise(resolve=>{window.grant=resolve});
      });
      await control.tap();
      await sample();
      await control.tap();
      await p.evaluate(()=>grant());
      assert.deepEqual(await log(),['unlock']);
      await control.tap();
      await sample();
      await control.tap();
      await p.evaluate(()=>{screen.orientation.lock=async mode=>{calls.push(mode)}});
      await control.tap();
      await sample();
      await p.evaluate(()=>grant());
      assert.deepEqual(await log(),['unlock','portrait-primary']);
      await p.waitForFunction(()=>motionState==='retry');
      assert.deepEqual(await log(),['unlock','portrait-primary','unlock']);
      assert.equal(await p.evaluate(()=>document.fullscreenElement),null);
      await p.evaluate(()=>{DeviceMotionEvent.requestPermission=async()=>'denied'});
      await control.tap();
      assert.equal(await control.getAttribute('data-state'),'denied');
      assert.deepEqual(await log(),['unlock','portrait-primary','unlock']);
    }
    assert.deepEqual(errors,[]);
    await p.close();
  }
  console.log('Portrait lock, platform hints, timeout, release, stale grants and foreground recovery passed');
}

const browser=await chromium.launch({channel:'msedge'});
try {
  const errors=[];
  const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},locale:'zh-TW'});
  await testPortrait(context);
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8500);
  await page.goto(preview);
  assert.equal(await page.title(),'骰盅');
  assert.equal(await page.getAttribute('meta[name="apple-mobile-web-app-title"]','content'),'骰盅');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-TW');
  const withoutApi=await context.newPage();
  await withoutApi.addInitScript(()=>{delete window.DeviceMotionEvent;});
  await withoutApi.goto(preview);
  assert.equal(await withoutApi.locator('#motion').getAttribute('data-state'),'unsupported');
  assert.ok(await withoutApi.locator('#motion').isDisabled());
  await withoutApi.close();
  const noSound=await context.newPage();
  await noSound.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined;});
  await noSound.goto(preview);
  await noSound.tap('#cup');
  await noSound.waitForFunction(()=>audio.blocked);
  assert.ok(await noSound.locator('#soundNotice').innerText());
  await noSound.waitForFunction(()=>seen);
  await noSound.close();
  const codes=await page.locator('option').evaluateAll(nodes=>nodes.slice(1).map(n=>n.value));
  for (const [w,h] of [[320,568],[390,844],[360,800],[768,1024],[800,1280],[960,720],[1440,900]]) {
    for (const [width,height] of [[w,h],[h,w]]) {
      await page.setViewportSize({width,height});
      const issues=await page.evaluate(codes=>{
        const problems=[];
        const checks=['#sound','#help','#settings','#motion','#cup'];
        for (const code of codes) {
          choice=code;
          translate();
          const visible=checks.filter(q=>!document.querySelector(q).hidden);
          for (const q of visible) {
            const e=document.querySelector(q);
            const box=e.getBoundingClientRect();
            if (box.right>innerWidth+.5||box.bottom>innerHeight+.5||box.x<0||box.y<0||
                box.width<43.9||box.height<43.9||e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)
              problems.push([code,q,box.x,box.y,box.width,box.height,e.scrollWidth,e.scrollHeight]);
          }
          const initial=motion.getBoundingClientRect();
          const head=el('help').getBoundingClientRect();
          if (innerWidth>innerHeight ? head.left>=initial.left : head.top>=initial.top) problems.push([code,'rotation']);
          for (const state of ['enable','waiting','denied','retry','active','needsHttps','unsupported']) {
            motionState=state;
            refresh();
            const box=motion.getBoundingClientRect();
            if (motion.scrollWidth>motion.clientWidth+1 || motion.scrollHeight>motion.clientHeight+1 ||
                box.y!==initial.y || !motion.textContent.trim() || motion.hidden)
              problems.push([code,state,box.y,box.width,motion.scrollWidth,motion.scrollHeight]);
          }
          for (const key of ['lockApple','lockAndroid']) {
            motion.querySelector('span').textContent=labels[key];
            const box=motion.getBoundingClientRect();
            if (motion.scrollHeight>motion.clientHeight+1 || motion.scrollWidth>motion.clientWidth+1 ||
                box.x!==initial.x || box.y!==initial.y) problems.push([code,key,motion.scrollHeight]);
          }
          motionState='enable';
          refresh();
          if (document.documentElement.scrollWidth>innerWidth) problems.push([code,'width']);
        }
        return problems;
      },codes);
      assert.deepEqual(issues,[],width+'x'+height+' '+JSON.stringify(issues.slice(0,3)));
    }
  }
  console.log('18 languages × 14 viewports');
  // Check the actual physical edges with both landscape rotations. The
  // browser surface rotates while the controls stay anchored to the handset.
  const rotated=await context.newPage();
  const cdp=await context.newCDPSession(rotated);
  await rotated.goto(preview);
  for(const [w,h] of [[390,844],[820,1180]]) for(const turn of [0,90,180,270]){
    const side=turn%180!==0;
    await rotated.setViewportSize({width:side?h:w,height:side?w:h});
    const edge=['top','left','bottom','right'][turn/90];
    const insets={top:0,bottom:0,left:0,right:0};
    insets[edge]=52;
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets});
    await rotated.evaluate(angle=>{
      const o=screen.orientation;
      Object.defineProperty(o,'type',{configurable:true,value:['portrait-primary','landscape-primary','portrait-secondary','landscape-secondary'][angle/90]});
      Object.defineProperty(o,'angle',{configurable:true,value:angle});
      o.dispatchEvent(new Event('change'));
    },turn);
    await rotated.waitForFunction(turn=>Number(document.documentElement.dataset.turn)===turn,turn);
    const header=await rotated.locator('#settings').boundingBox();
    const footer=await rotated.locator('#motion').boundingBox();
    const distance=b=>[b.y,b.x,h-b.y-b.height,h-b.x-b.width][turn/90];
    assert.ok(distance(header)>=52+28 && distance(footer)>h-100,JSON.stringify({turn,header,footer}));
    await rotated.tap('#settings');
    for(const id of ['add','subtract','audioEnabled','language','close']) {
      const b=await rotated.locator('#'+id).boundingBox();
      assert.ok(b.width>=44 && b.height>=44 && b.x>=0 && b.y>=0 && b.x+b.width<=(side?h:w) && b.y+b.height<=(side?w:h));
    }
    await rotated.tap('#close');
  }
  await rotated.close();
  console.log('Both side edges, inverted view, safe areas and settings on phone and tablet passed');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.locator('#roll').count(),0);
  assert.ok(await page.locator('#count').isHidden());
  await page.tap('#settings');
  await page.tap('#audioEnabled');
  assert.equal(await page.evaluate(()=>audio.enabled),false);
  await page.tap('#audioEnabled');
  await page.selectOption('#language','ja');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('lang'),'ja');
  await page.goto(preview+'?lang=ar');
  assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
  await page.tap('#settings');
  await page.selectOption('#language','auto');
  await page.tap('#close');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-TW');
  const speaker=page.locator('#sound');
  const bottom=await page.locator('#cup').boundingBox();
  assert.equal(await speaker.getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>!!audio.ctx),false);
  await speaker.tap();
  await page.reload();
  assert.equal(await speaker.getAttribute('aria-pressed'),'false');
  await page.tap('#cup');
  await page.waitForFunction(()=>seen);
  assert.equal(await page.evaluate(()=>!!audio.ctx),false);
  await page.tap('#help');
  await page.tap('#listen');
  await page.waitForFunction(()=>Object.keys(audio.buffers).length===3);
  await page.waitForFunction(()=>!audio.sources.size);
  await page.tap('#close');
  assert.equal(await speaker.getAttribute('aria-pressed'),'false');
  await speaker.tap();
  assert.deepEqual(await page.locator('#cup').boundingBox(),bottom);
  await page.reload();
  assert.equal(await speaker.getAttribute('aria-pressed'),'true');
  console.log('Blocked audio fallback, mute persistence, preview without unmuting and control positions passed');
  const state=()=>page.locator('#motion').getAttribute('data-state');
  assert.equal(await state(),'enable');
  const position=await page.locator('#motion').boundingBox();
  await page.evaluate(()=>{DeviceMotionEvent.requestPermission=async()=>'denied';});
  await page.tap('#motion');
  await page.waitForFunction(()=>motionState==='denied');
  await page.tap('#cup');
  await page.waitForFunction(()=>seen);
  assert.equal(await state(),'denied');
  await page.waitForFunction(()=>audio.serial>0 && !audio.sources.size);
  assert.equal(await page.evaluate(()=>audio.ctx.state),'running');
  const result=await page.locator('#status').innerText();
  assert.equal(result,await page.evaluate(()=>cup.scores().join(' · ')));
  assert.equal((await page.locator('#motion').boundingBox()).y,position.y);
  await page.evaluate(()=>{DeviceMotionEvent.requestPermission=async()=>'granted';});
  await page.tap('#motion');
  assert.ok(await page.locator('#retry').isVisible());
  await page.tap('#retry');
  assert.equal(await state(),'waiting');
  await page.evaluate(()=>dispatchEvent(new DeviceMotionEvent('devicemotion')));
  await page.waitForFunction(()=>motionState==='retry');
  assert.equal(await page.locator('#status').innerText(),result);
  await page.tap('#motion');
  // Use realistic sample timing. Send linear acceleration separately from gravity.
  async function sample(mode,count) {
    await page.evaluate(async([mode,count])=>{
      for (let i=0;i<count;i++) {
        const tilt=(mode==='lower'?i/count:mode==='flat'?1:0)*Math.PI/2;
        const x=mode==='shake'?16*Math.sin(i*.42):0, y=mode==='shake'?12*Math.cos(i*.42):0;
        const side=mode==='side';
        dispatchEvent(new DeviceMotionEvent('devicemotion',{acceleration:{x,y,z:0},
          accelerationIncludingGravity:{x:x+(side?9.81:0),y:y+(side?0:9.81*Math.cos(tilt)),z:9.81*Math.sin(tilt)}}));
        await new Promise(r=>setTimeout(r,17));
      }
    },[mode,count]);
  }
  await sample('still',3);
  assert.equal(await state(),'active');
  await page.waitForFunction(()=>motionState==='retry');
  assert.equal(await page.locator('#status').innerText(),result);
  await page.tap('#motion');
  await sample('still',5);
  await page.tap('#help');
  await page.waitForTimeout(3600);
  await page.tap('#close');
  await page.waitForFunction(()=>motionState==='waiting');
  await sample('still',5);
  assert.equal(await state(),'active');
  assert.equal(await page.locator('#status').innerText(),result);
  await page.tap('#settings');
  await page.tap('#subtract');
  await page.tap('#add');
  await page.tap('#close');
  console.log('Unsupported API, denied permission, invalid data, signal loss, retry and help recovery passed');
  const coords=()=>page.locator('#cup').boundingBox();
  const initial=await coords();
  await sample('still',14);
  assert.equal(await page.evaluate(()=>motionState==='active' && phase==='ready'),true);
  const beforeShake=await page.evaluate(()=>audio.serial);
  await sample('shake',34);
  assert.ok(await page.evaluate(()=>audio.serial)>beforeShake);
  assert.equal(await page.evaluate(()=>phase),'rolling');
  assert.deepEqual(await coords(),initial);
  await page.setViewportSize({width:844,height:390});
  await sample('side',47);
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.turn),'90');
  assert.ok(await page.evaluate(()=>phase==='rolling' && cup.bodies.some(b=>b.position.x < -1.3)));
  await sample('flat',30);
  assert.equal(await page.evaluate(()=>phase==='rolling' && target===0 && !seen),true);
  await page.setViewportSize({width:390,height:844});
  await sample('still',35);
  await page.waitForFunction(()=>phase==='locked');
  const scores=await page.evaluate(()=>cup.scores());
  assert.equal(await page.evaluate(()=>view),0);
  const beforeReveal=await page.evaluate(()=>audio.serial);
  await sample('side',28);
  await sample('flat',28);
  assert.equal(await page.evaluate(()=>view===0 && !seen),true);
  await sample('still',30);
  await sample('lower',42);
  await sample('flat',18);
  await page.waitForFunction(()=>seen);
  assert.deepEqual(await page.evaluate(()=>cup.scores()),scores);
  assert.equal(await page.evaluate(()=>audio.serial),beforeReveal);
  assert.equal(await page.locator('#status').innerText(),scores.join(' · '));
  assert.ok(await page.locator('#cup').isDisabled());
  assert.equal(await page.locator('#status').evaluate(e=>getComputedStyle(e).clipPath),'inset(50%)');
  await page.evaluate(()=>el('cup').click());
  assert.deepEqual(await page.evaluate(()=>cup.scores()),scores);
  assert.deepEqual(await coords(),initial);
  await sample('still',22);
  await sample('shake',17);
  assert.equal(await page.evaluate(()=>phase),'rolling');
  assert.equal(await state(),'active');
  await speaker.tap();
  const afterMute=await page.evaluate(()=>audio.serial);
  assert.equal(await page.evaluate(()=>audio.sources.size),0);
  await page.tap('#motion');
  assert.equal(await state(),'enable');
  await page.waitForFunction(()=>seen);
  assert.equal(await page.evaluate(()=>audio.serial),afterMute);
  await speaker.tap();
  await page.tap('#settings');
  await page.tap('#add');
  await page.tap('#close');
  await page.tap('#cup');
  await page.waitForFunction(()=>seen);
  assert.equal(await page.evaluate(()=>cup.scores().length),4);
  console.log('Permission denial, retry, shake, upright stop, tilt, repeat, tap, stable controls',scores);
  const dir=mkdtempSync(join(tmpdir(),'webDice-'));
  const file=join(dir,'webDice.html');
  for (const key of ['Control+s','Meta+s','link']) {
    if (key==='link') await page.tap('#help');
    const pending=page.waitForEvent('download');
    if (key==='link') await page.click('#offline');
    else await page.keyboard.press(key);
    const dl=await pending;
    await dl.saveAs(file);
    assert.deepEqual(readFileSync(file),readFileSync('offline.html'));
  }
  await context.setOffline(true);
  await page.reload();
  assert.equal(await page.locator('#count').textContent(),'4');
  await page.tap('#cup');
  await page.waitForFunction(()=>seen);
  assert.ok(await page.evaluate(()=>audio.serial>0 && !audio.blocked));
  const offline=await browser.newContext({offline:true});
  const single=await offline.newPage();
  single.on('pageerror',e=>errors.push(e.message));
  single.setDefaultTimeout(9000);
  await single.goto(pathToFileURL(file).href);
  await single.click('#settings');
  await single.selectOption('#language','fr');
  await single.reload();
  assert.equal(await single.locator('html').getAttribute('lang'),'fr');
  await single.click('#cup');
  await single.waitForFunction(()=>seen);
  assert.equal(await single.evaluate(()=>cup.scores().length),3);
  assert.equal(await single.locator('#status').innerText(),await single.evaluate(()=>cup.scores().join(' · ')));
  assert.ok(await single.evaluate(()=>audio.serial>0 && !audio.blocked));
  assert.deepEqual(errors,[]);
  console.log('Downloads, offline website, separate offline file and roll passed');
} finally {
  await browser.close();
}
