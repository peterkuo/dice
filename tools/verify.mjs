import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('the screen lock is optional and both device guides are available offline',()=>{
  assert.equal(JSON.parse(read('manifest.webmanifest')).orientation,'portrait-primary');
  assert.doesNotMatch(read('app.js'),/requestFullscreen/);
  assert.match(offlineHTML(),/data-text="lockGuide"/);
  for (const [lang,t] of Object.entries(messages)) {
    assert.notEqual(t.lockApple,t.lockAndroid,lang);
    for (const device of ['iPhone','iPad','Android']) assert.ok(t.lockGuide.includes(device),lang);
  }
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const moreAppsRe = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]+<\/a>/g;
  assert.equal((html.match(moreAppsRe) || []).length, 1, 'Expected one R042 directory link in offline HTML');
  assert.doesNotMatch(html.replace(moreAppsRe, '').replace(/<a\b[^>]*id="feedback"[^>]*href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/[^"]*"[^>]*>[^<]*<\/a>/g, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
  assert.match(read('index.html'), /<span class="version-wrap" dir="ltr"><small id="version"><\/small><span class="byline"> by TaiOne<\/span><\/span>/);
  assert.match(read('style.css'), /\.version-wrap\s*\{[^}]*user-select\s*:\s*text/);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel?.includes('TaiOne') && t.moreAppsLabel !== t.moreApps, lang + ' moreAppsLabel');
  }
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes installed and browser updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate,'檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const [phase,motionState,busy] of [
    ['ready','enable',false], ['ready','waiting',true], ['ready','active',true],
    ['rolling','enable',true], ['locked','enable',true]
  ]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {open:true}};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', phase, motionState,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.ok(css.includes('--t:env(safe-area-inset-top,0px)'));
  assert.ok(css.includes('calc(var(--t) + var(--top-gap))'));
  for(const edge of ['left','right','bottom']) assert.ok(css.includes('--t:env(safe-area-inset-'+edge+',0px)'));
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('every public directory locale names the dice cup instead of the project ID', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), Object.keys(messages).sort());
  for (const [lang, label] of Object.entries(names)) {
    assert.ok(typeof label === 'string' && label.trim(), lang);
    assert.doesNotMatch(label.trim(), /^webDice$/i, lang);
  }
  assert.equal(names.en, 'Dice Cup');
  assert.equal(names['zh-TW'], '骰盅');
  assert.equal(names['zh-CN'], '骰盅');
  assert.equal(names.ja, 'ダイスカップ');
});

const {Cup, Sensor, top, normals, radius, height}=createRequire(import.meta.url)('../physics.js');

test('opposite sides sum to seven and initial faces agree with the view',()=>{
  normals.forEach((n,i)=>assert.equal(n.dot(normals[5-i]),-1));
  assert.deepEqual(new Cup(3).scores(),[4,1,5]);
});

test('linear forces follow the device, including landscape, reversed polarity and gravity-only sensors',()=>{
  for (const sign of [-1,1]) for (const angle of [0,90,180,270]) {
    const s=new Sensor();
    const axes=(x,y,z)=>{
      const a=-angle*Math.PI/180;
      return {x:sign*(x*Math.cos(a)-y*Math.sin(a)),y:sign*(x*Math.sin(a)+y*Math.cos(a)),z:sign*z};
    };
    let now=1000;
    const sample=(x=0,flat=false)=>s.sample({
      accelerationIncludingGravity:axes(x,flat?0:9.81,flat?9.81:0),
      acceleration:axes(x,0,0)},angle,now+=16);
    assert.ok(sample().upright);
    assert.equal(sample(15).shaking,false);
    for(let i=0;i<9;i++) sample(12);
    const reading=sample(12);
    assert.ok(reading.shaking && reading.gravity[0]<-80);
    assert.ok(sample(-12).gravity[0]>80);
    for(let i=0;i<50;i++) sample(0,true);
    assert.equal(s.tilt,1);
    assert.equal(sample(0,true).shaking,false);
  }
  const s=new Sensor();
  assert.equal(s.sample({},0,40),undefined);
  for (let i=0;i<60;i++) {
    const t=i/59*Math.PI/2;
    const reading=s.sample({accelerationIncludingGravity:{x:0,y:9.8*Math.cos(t),z:9.8*Math.sin(t)}},0,i*17);
    assert.equal(reading.shaking,false);
  }
  assert.ok(s.tilt>.9);
});

test('hardware axes survive browser rotation and sideways tilts never reveal dice',()=>{
  const {orientation,baseRadius,baseDepth}=createRequire(import.meta.url)('../physics.js');
  assert.ok(Math.abs((height+.055+baseDepth)/(2*baseRadius)-255/190)<.001);
  for(const native of [0,90]) {
    const s=new Sensor();
    let time=100;
    function feed(turn,x,y,z) {
      const angle=(turn+native)%360;
      const type=['portrait-primary','landscape-primary','portrait-secondary','landscape-secondary'][turn/90];
      const frame=orientation(angle,type);
      assert.equal(frame.turn,turn);
      const g=native ? {x:y,y:-x,z} : {x,y,z};
      let sample;
      for(let i=0;i<45;i++) sample=s.sample({accelerationIncludingGravity:g},frame.portrait,time+=17);
      return sample;
    }
    for(const turn of [90,270,180]){
      assert.ok(feed(0,0,9.81,0).upright);
      const side=feed(turn,turn===90?9.81:turn===270?-9.81:0,turn===180?-9.81:0,0);
      assert.ok(side.sideways && !side.upright);
      assert.ok(turn===180 ? side.gravity[1]>45 : turn===90 ? side.gravity[0]<-45 : side.gravity[0]>45);
      feed(turn,0,0,9.81);
      assert.equal(s.tilt,0);
    }
    feed(0,0,9.81,0);
    feed(0,0,0,-9.81);
    assert.equal(s.tilt,0);
    feed(0,0,9.81,0);
    feed(0,0,6.9,6.9);
    assert.ok(s.tilt>.4 && s.tilt<.6);
    feed(0,0,0,9.81);
    assert.equal(s.tilt,1);
  }
});

test('a measured shake produces collisions and settles without rolling the faces again',()=>{
  for(let count=1;count<=6;count++){
    const cup=new Cup(count);
    let wall=false, pair=false;
    for(let i=0;i<175;i++) {
      const wave=Math.sin(i*.18);
      cup.step({gravity:[125*wave,-48+130*Math.cos(i*.18),65*wave],spin:[-45,25,70*wave]});
      for(const contact of cup.world.contacts) {
        if (contact.bi.mass && contact.bj.mass) pair=true;
        else wall=true;
      }
      for(const {position:p} of cup.bodies) {
        assert.ok(p.y>0 && p.y<height && Math.hypot(p.x,p.z)<radius);
      }
    }
    assert.ok(wall && (count===1 || pair));
    let steps=0;
    while(!cup.step()) assert.ok(++steps<350);
    for(const [i,b] of cup.bodies.entries()) {
      assert.equal(top(b.quaternion).value,top(cup.spread[i].quaternion).value);
      assert.ok(top(b.quaternion).alignment>.9999);
      assert.equal(b.position.y,.5);
      assert.equal(b.velocity.length(),0);
      for(const other of cup.bodies.slice(i+1)) assert.ok(other.position.distanceTo(b.position)>.998);
    }
  }
});

test('a stack is separated with its upward values preserved',()=>{
  const c=new Cup(2);
  c.bodies[0].position.set(0,.5,0);
  c.bodies[1].position.set(0,1.5,0);
  for(let i=0;i<350 && !c.step();i++) {}
  assert.ok(c.bodies[0].position.distanceTo(c.bodies[1].position)>=1);
  assert.deepEqual(c.scores().sort(),[1,4]);
});

test('browser build contains local physics and the complete dependency notice',()=>{
  assert.ok(offlineHTML().includes(read('THIRD_PARTY.txt').trim()));
  assert.doesNotMatch(read('cannon.js'),/require\(/);
  const sandbox={result:null};
  runInNewContext(read('cannon.js')+'\n'+read('physics.js')+'\nresult=new Dice.Cup(2).scores().join();', sandbox);
  assert.equal(sandbox.result,'4,1');
});

test('Pages links and sitemap cover the default and all 18 languages',()=>{
  const url='https://peterkuo.github.io/dice/';
  const html=read('index.html');
  assert.ok(html.includes('rel="canonical" href="'+url+'"'));
  const links=[...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
  const expected=[['x-default',url],...Object.keys(messages).map(lang=>[lang,url+'?lang='+lang])];
  assert.deepEqual(links.map(m=>m.slice(1)),expected);
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)/g)].map(m=>m[1]),expected.map(row=>row[1]));
  assert.ok(read('README.md').includes(']('+url+')'));
});

test('both shoulders of the dome deflect an upward throw inward before the crown',()=>{
  function impact(x) {
    const cup=new Cup(1);
    const b=cup.bodies[0];
    b.position.set(x,1,0);
    b.quaternion.set(0,0,0,1);
    b.velocity.set(0,29,0);
    for (let i=0;i<60;i++) {
      cup.step();
      if (cup.world.contacts.length) return {y:b.position.y,vx:b.velocity.x,vy:b.velocity.y};
    }
    assert.fail('Throw missed the cover');
  }
  const center=impact(0);
  assert.ok(center.vy<0 && Math.abs(center.vx)<1);
  for (const x of [-1.4,1.4]) {
    const side=impact(x);
    assert.ok(side.y<center.y-.4);
    assert.ok(side.vx*x<0);
  }
});

const {synth, volume}=createRequire(import.meta.url)('../sound.js');

test('only approaching contacts produce sound, once per pair, with the right material',()=>{
  for (const kind of ['dice','glass','felt','still']) {
    const hits=[];
    const cup=new Cup(kind==='dice'?2:1,(...event)=>hits.push(event));
    for (const [i,b] of cup.bodies.entries()) {
      b.position.set(kind==='dice'?i*2-1:0,kind==='still'?.5:2,0);
      b.quaternion.set(0,0,0,1);
      b.velocity.set(kind==='dice'?6-i*12:0,kind==='glass'?29:kind==='felt'?-15:0,0);
    }
    for(let i=0;i<30;i++) cup.step();
    assert.deepEqual(hits.map(hit=>hit[0]),kind==='still'?[]:[kind]);
    for (const [,speed,x] of hits) assert.ok(speed>5 && Math.abs(x)<.01);
  }
});

test('sound levels rise with impact speed and each material decays to silence',()=>{
  for (const rate of [44100,48000]) {
    const timbres=[];
    for (const kind of ['dice','glass','felt']) {
      const samples=synth(kind,rate);
      assert.ok(samples.every(Number.isFinite));
      const peak=Math.max(...samples.map(Math.abs));
      assert.ok(peak>.7 && peak*volume(kind,40)<.65);
      assert.ok(Math.max(...samples.slice(-100).map(Math.abs))<.005);
      assert.equal(volume(kind,.2),0);
      assert.ok(volume(kind,2)<volume(kind,8) && volume(kind,8)<volume(kind,15));
      assert.equal(volume(kind,19),volume(kind,50));
      for (const other of timbres) assert.notDeepEqual(samples,other);
      timbres.push(samples);
    }
  }
});

test('audio feedback does not change identical throws or consume throw randomness',()=>{
  const quiet=new Cup(3), audible=new Cup(3,kind=>synth(kind,44100));
  for (const cup of [quiet,audible]) {
    for (const [i,b] of cup.bodies.entries()) {
      b.velocity.set(i-2,18,5-i);
      b.angularVelocity.set(15,-8+i,17);
    }
    for (let i=0;i<350;i++) if (cup.step()) break;
  }
  assert.deepEqual(quiet.scores(),audible.scores());
  assert.deepEqual(quiet.bodies.map(b=>b.position),audible.bodies.map(b=>b.position));
  assert.doesNotMatch(read('sound.js'),/Math\.random/);
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/dice/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/dice/');
    assert.equal(u.searchParams.get('t'),'dice');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///dice/index.html','http://localhost/dice/',
    'https://example.org/dice/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('R037 directory launches use browser cache without touching installed cache', async () => {
  const scope = 'https://example.org/dice/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), { self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); } });
  let result;
  events.fetch({ request: { url: scope + '?from=webApps&lang=zh-TW', mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
  const html = await (await result).text();
  assert.match(html, /__assets=browser.*2$/);
  assert.match(html, /__fromWebApps=true/);
  assert.equal(checks, 1);
  assert.deepEqual(state, { manual: 1, browser: 2 });

  // site.js treats from=webApps as browser mode even when standalone is true, and strips internal params.
  let replaced = null;
  const hint = { dataset: { text: 'browserUpdates' } };
  const elements = { update: { hidden: false }, updateStatus: { dataset: {} } };
  const document = { documentElement: { lang: 'en' }, visibilityState: 'visible',
    getElementById: id => elements[id], querySelector: q => q === '[data-text="browserUpdates"]' ? hint : { open: false } };
  const posted = [];
  const active = { postMessage(msg) { posted.push(msg); } };
  const navigator = { standalone: true, serviceWorker: { controller: null, register: async () => ({}), ready: Promise.resolve({ active }) } };
  runInNewContext(read('site.js'), {
    document, navigator, messages, RELEASE: 'v015', phase: 'ready', motionState: 'enable',
    window: {}, URL, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
    history: { state: null, replaceState: (_, __, u) => { replaced = u; } },
    location: { protocol: 'https:', href: 'https://example.org/dice/?from=webApps&__launch=browser&lang=zh-TW', search: '?from=webApps&__launch=browser&lang=zh-TW' }
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.update.hidden, true);
  assert.equal(hint.dataset.text, 'browserUpdates');
  assert.deepEqual(posted, ['prime-browser']);
  assert.equal(replaced, 'https://example.org/dice/?lang=zh-TW');
});

test('R053 share button lives in Help and R034 emphasizes instructions safely without innerHTML', () => {
  const html = read('index.html');
  assert.match(html, /<div id="manual">[\s\S]*?id="share"[\s\S]*?data-text="instructions"/);
  assert.doesNotMatch(html.split('</main>')[0], /id="share"/);
  assert.doesNotMatch(read('app.js'), /\.innerHTML\b/);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.share?.trim() && t.shareCopied?.trim(), lang + ' share');
    assert.match(t.lockGuide, /\*\*(iPhone|iPad|Android)\*\*/, lang + ' lockGuide bold');
    assert.match(t.privacy, /\*\*HTTPS\*\*/, lang + ' privacy bold');
  }
});

test('R2 baseline: Open Graph, design tokens, reduced motion, fatal handler, schemaVersion and ? shortcut', () => {
  const html = read('index.html');
  const css = read('style.css');
  const js = read('app.js');
  for (const prop of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
    assert.match(html, new RegExp('<meta property="' + prop + '" content="[^"]+"'));
  }
  assert.match(html, /<meta property="og:type" content="website">/);
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min: 44px']) {
    assert.ok(css.includes(token), 'missing token ' + token);
  }
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(html, /id="fatalNotice"[^>]*hidden/);
  assert.match(html, /id="shareToast"/);
  assert.match(js, /SCHEMA_VERSION\s*=\s*1/);
  assert.match(js, /window\.addEventListener\('error'/);
  assert.match(js, /window\.addEventListener\('unhandledrejection'/);
  assert.match(js, /event\.key !== '\?'/);
  assert.match(js, /1800\)/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const k of ['fatalMsg', 'fatalReload', 'fatalReset']) assert.ok(t[k]?.trim(), lang + ' ' + k);
  }
});

test('v017 REVIEW fixes: #motion auto height & desktop state, Space/1-6 shortcuts, silent settings audio, collapsible Help', () => {
  const html = read('index.html');
  const css = read('style.css');
  const js = read('app.js');
  const site = read('site.js');
  assert.match(css, /#motion\s*\{[^}]*min-height:\s*var\(--tap-min\);\s*height:\s*auto/);
  assert.match(css, /#motion\[data-state="unsupported"\]::before\s*\{\s*display:\s*none\s*\}/);
  assert.match(css, /@media\s*\(hover:\s*none\)\s*and\s*\(pointer:\s*coarse\)\s*\{\s*#offline small\s*\{\s*display:\s*none\s*\}\s*\}/);
  assert.match(js, /event\.code === 'Space'/);
  assert.match(js, /\^\[1-6\]\$/);
  assert.match(js, /function toggleSound\(fromHeader\)/);
  assert.match(js, /el\('audioEnabled'\)\.onchange\s*=\s*\(\)\s*=>\s*toggleSound\(false\)/);
  assert.match(html, /<details id="offlineTools"[\s\S]*?<\/details>/);
  assert.match(html, /<details id="installGuide"[\s\S]*?<\/details>/);
  assert.doesNotMatch(site, /· GoatCounter/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const k of ['tapDesktop', 'offlineUpdatesTitle', 'installTitle']) assert.ok(t[k]?.trim(), lang + ' ' + k);
  }
});

import '../tests/constitution.test.mjs';
