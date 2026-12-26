'use strict';

const el = id => document.getElementById(id);
const SCHEMA_VERSION = 1;
const storageKey = 'webDice.language';
function readMeta() {
  try {
    const raw = localStorage.getItem('webDice.meta');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && Number.isInteger(parsed.schemaVersion) && parsed.schemaVersion >= 1) {
      return parsed;
    }
  } catch {}
  return null;
}
if (readMeta()?.schemaVersion !== SCHEMA_VERSION) {
  try { localStorage.setItem('webDice.meta', JSON.stringify({ schemaVersion: SCHEMA_VERSION })); } catch {}
}

let fatalShown = false;
let labels;
function showFatal() {
  if (fatalShown) return;
  const box = el('fatalNotice');
  if (!box) return;
  fatalShown = true;
  if (labels?.fatalMsg) {
    if (el('fatalText')) el('fatalText').textContent = labels.fatalMsg;
    if (el('fatalReload')) el('fatalReload').textContent = labels.fatalReload;
    if (el('fatalReset')) el('fatalReset').textContent = labels.fatalReset;
  }
  box.hidden = false;
}
el('fatalReload')?.addEventListener('click', () => history.go(0));
el('fatalReset')?.addEventListener('click', () => {
  try { localStorage.removeItem('webDice.language'); } catch {}
  try { localStorage.removeItem('webDice.dice'); } catch {}
  try { localStorage.removeItem('webDice.sound'); } catch {}
  try { localStorage.removeItem('webDice.meta'); } catch {}
  history.go(0);
});
window.addEventListener('error', event => {
  if (event.target && event.target !== window) return;
  const msg = String(event.message || '');
  if (/ResizeObserver loop/i.test(msg)) return;
  showFatal();
});
window.addEventListener('unhandledrejection', event => {
  if (event.reason?.name === 'AbortError') return;
  showFatal();
});

const language = el('language');
const dialog = document.querySelector('dialog');
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function setRichText(node, text) {
  if (!text || !text.includes('**')) { node.textContent = text || ''; return; }
  const parts = text.split(/\*\*([^*]+)\*\*/g);
  const frag = document.createDocumentFragment();
  parts.forEach((part, i) => {
    if (!part) return;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = part;
      frag.append(strong);
    } else frag.append(document.createTextNode(part));
  });
  node.replaceChildren(frag);
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[code];
  document.documentElement.lang = code;
  updateInstallName(code);
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  labels=t;
  showSound();
  refresh();
  language.value = choice || 'auto';
  for (const id of ['language','help','settings','close','add','subtract']) el(id).setAttribute('aria-label',t[id]);
  for (const node of document.querySelectorAll('[data-text]')) setRichText(node, t[node.dataset.text]);
  el('moreApps')?.setAttribute('aria-label',t.moreAppsLabel);
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
function clearShareFeedback() {
  clearTimeout(shareToastTimer);
  shareToastTimer = undefined;
  const toast = el('shareToast');
  if (toast) toast.classList.remove('show');
  const note = el('shareStatus');
  if (note) { note.textContent = ''; note.hidden = true; }
}
function openPanel(settings) {
  el('guide').dataset.text=settings ? 'settings' : 'help';
  el('guide').textContent=labels[el('guide').dataset.text];
  el('options').hidden=!settings;
  el('manual').hidden=settings;
  if (!settings) clearShareFeedback();
  dialog.showModal();
  dialog.scrollTop=0;
}
el('help').onclick=()=>openPanel(false);
el('settings').onclick=()=>openPanel(true);
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
      event.key !== '?' || dialog.open) return;
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(event.target?.tagName || '')) return;
  event.preventDefault();
  openPanel(false);
});
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || dialog.open) return;
  const tag = event.target?.tagName || '';
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) return;
  if (event.key === ' ' || event.code === 'Space') {
    if (/^(BUTTON|A|SUMMARY)$/.test(tag)) return;
    if (!el('cup').disabled) {
      event.preventDefault();
      begin(true);
    }
    return;
  }
  if (/^[1-6]$/.test(event.key)) {
    change(Number(event.key));
  }
});
let shareToastTimer;
function showShareToast(message) {
  const toast = el('shareToast');
  const pill = toast?.querySelector('span');
  if (!toast || !pill) return;
  clearTimeout(shareToastTimer);
  pill.textContent = message;
  toast.classList.add('show');
  shareToastTimer = setTimeout(() => {
    toast.classList.remove('show');
    shareToastTimer = undefined;
  }, 1800);
}
const shareBtn = el('share');
if (shareBtn) shareBtn.onclick = async () => {
  const url = 'https://peterkuo.github.io/dice/';
  const note = el('shareStatus');
  if (note) { note.textContent = ''; note.hidden = true; }
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    showShareToast(labels.shareCopied);
  } catch {
    if (note) { note.textContent = url; note.hidden = false; }
  }
};

const draw=makeRenderer(document.querySelector('canvas'));
const sensor=new Dice.Sensor();
const motion=el('motion'), statusLine=el('status');
const touch=navigator.maxTouchPoints>0 || matchMedia('(pointer: coarse)').matches;
let portrait;
function orient() {
  // A touch laptop's desktop orientation describes its monitor, not the cup.
  if (!touch || (window.orientation===undefined && /Win|Mac|Linux x86/.test(navigator.platform))) return;
  const screenInfo=screen.orientation;
  const angle=screenInfo?.angle ?? window.orientation ?? 0;
  const frame=Dice.orientation(angle,screenInfo?.type);
  // Once portrait is known, do not rebase motion during screen rotation.
  if (portrait===undefined || screenInfo?.type?.startsWith('portrait')) portrait=frame.portrait;
  document.documentElement.dataset.turn=frame.portrait===portrait ? frame.turn : (angle-portrait+360)%360;
}
orient();
screen.orientation?.addEventListener?.('change',orient);
window.addEventListener('orientationchange',orient);
window.addEventListener('resize',orient);
const motionBlocked=!touch ? 'unsupported' : !window.isSecureContext ? 'needsHttps' :
  !window.DeviceMotionEvent ? 'unsupported' : null;
let motionState=motionBlocked || 'enable';
let signalTimer, subscribed=false;
// Locking is optional. Keep the device-relative layout even when the browser
// requires fullscreen, and never wait for a lock before processing motion.
const appleDevice=/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints>1 && /Mac/.test(navigator.platform));
const lockTipKey=appleDevice ? 'lockApple' : 'lockAndroid';
let portraitRequest=null, lockTipTimer, tipShown=false;

function unlockPortrait() {
  try { screen.orientation?.unlock?.(); } catch {
    // The browser may already have released the screen on backgrounding.
  }
}

function releasePortrait() {
  const held=portraitRequest?.held;
  portraitRequest=null;
  clearTimeout(lockTipTimer);
  lockTipTimer=undefined;
  if (held) unlockPortrait();
}

async function lockPortrait() {
  if (!subscribed || document.hidden || portraitRequest) return;
  const request=portraitRequest={held:false,failed:false};
  try {
    if (typeof screen.orientation?.lock==='function') {
      await screen.orientation.lock('portrait-primary');
      // A late grant must neither leak a lock nor unlock a newer session.
      if (portraitRequest!==request) {
        if (!portraitRequest || portraitRequest.failed) unlockPortrait();
        return;
      }
      request.held=true;
      return;
    }
  } catch {
    if (portraitRequest!==request) return;
  }
  request.failed=true;
  showMotion();
}

function showMotion() {
  const enabled=motionState==='active';
  if (enabled && portraitRequest?.failed && !tipShown && !dialog.open && !document.hidden) {
    tipShown=true;
    lockTipTimer=setTimeout(()=>{
      lockTipTimer=undefined;
      showMotion();
    },4200);
  }
  motion.dataset.state=motionState;
  motion.disabled=!!motionBlocked || motionState==='waiting';
  const caption=motion.querySelector('span');
  let hint=labels[motionState];
  if (enabled && lockTipTimer!==undefined) hint=labels[lockTipKey];
  else if (motionState==='unsupported') hint=!touch && labels.tapDesktop ? labels.tapDesktop : labels.tap;
  else if (['enable','needsHttps','retry'].includes(motionState)) hint+=' · '+labels.tap;
  if (caption.textContent!==hint) caption.textContent=hint;
  motion.setAttribute('aria-pressed',String(enabled));
  motion.title=enabled ? labels.disable : hint;
  motion.setAttribute('aria-label',motion.title);
}

let total=3;
try { total=Number(localStorage.getItem('webDice.dice')) || 3; } catch {}
if (!Number.isInteger(total) || total<1 || total>6) total=3;
const sound=el('sound'), audio=new DiceAudio.Player(showSound);
try { audio.enabled=localStorage.getItem('webDice.sound')!=='off'; } catch {}
let noticeTimer, hitDelay=0;
function showSound() {
  el('audioEnabled').checked=audio.enabled;
  const failed=audio.enabled && audio.blocked;
  sound.classList.toggle('fault',failed);
  sound.setAttribute('aria-pressed',String(audio.enabled));
  sound.setAttribute('aria-label',failed ? labels.soundBlocked : labels.sound);
  sound.title=failed ? labels.soundBlocked : labels.sound;
  el('soundError').textContent=audio.blocked ? labels.soundBlocked : '';
  clearTimeout(noticeTimer);
  el('soundNotice').textContent=failed && !dialog.open ? labels.soundBlocked : '';
  noticeTimer=setTimeout(()=>{el('soundNotice').textContent='';},4000);
}
function toggleSound(fromHeader) {
  audio.enabled=!audio.enabled;
  try { localStorage.setItem('webDice.sound',audio.enabled?'on':'off'); } catch {}
  showSound();
  if (!audio.enabled) return audio.stop();
  if (fromHeader) el('soundNotice').textContent=labels.soundHint;
  audio.unlock().then(ok=>{
    if (ok && fromHeader && phase!=='rolling') audio.hit('dice',10);
    else if (!ok) showSound();
  });
}
el('audioEnabled').onchange=()=>toggleSound(false);
sound.onclick=()=>toggleSound(true);
el('listen').onclick=()=>audio.preview();
function impact(kind,speed,x) {
  if (!dialog.open) audio.hit(kind,speed,x,hitDelay);
}
let cup=new Dice.Cup(total,impact);
let phase='ready';
let view=0, target=0, lastFrame=0, frame=0, remainder=0;
let drive, lastForce=0, uprightSince=null, restingSince=null, manual=false, seen=false, protectedUntil=0;

function refresh() {
  el('count').textContent=total;
  el('subtract').disabled=total<=1 || phase==='rolling';
  el('add').disabled=total>=6 || phase==='rolling';
  const showResult=phase==='locked' && seen;
  el('retry').hidden=motionState!=='denied';
  showMotion();
  const enabled=motionState==='active';
  const button=el('cup');
  button.disabled=enabled || phase==='rolling' || motionState==='waiting';
  button.setAttribute('aria-label',enabled ? labels.shake : labels.tap);
  // Keep the result accessible to screen readers without adding a scoreboard.
  statusLine.textContent=showResult ? cup.scores().join(' · ') : '';
}

let spread=1;
function render() { draw(cup,view,spread); }
function schedule() {
  if (!frame && !document.hidden) frame=requestAnimationFrame(animate);
}
function animate(now) {
  frame=0;
  const elapsed=lastFrame ? Math.min(.067,(now-lastFrame)/1000) : 1/60;
  lastFrame=now;
  if (phase==='rolling') {
    // Do not integrate stale acceleration or substitute upright gravity during a dropout.
    if (!manual && (dialog.open || motionState==='waiting' || (drive && now-lastForce>150))) {
      lastFrame=0;
      return;
    }
    remainder+=elapsed;
    hitDelay=0;
    while (remainder>=Dice.dt) {
      remainder-=Dice.dt;
      const active=manual ? null : drive;
      const rested=cup.step(active);
      hitDelay+=Dice.dt;
      if (rested) {
        phase='locked';
        spread=cup.spread ? 0 : 1;
        protectedUntil=now+600;
        target=manual ? 1 : sensor.tilt;
        refresh();
        break;
      }
    }
  }
  spread=Math.min(1,spread+elapsed*3.8);
  const speed=phase==='rolling' ? 13 : 5.9;
  view+=(target-view)*(1-Math.exp(-elapsed*speed));
  if (Math.abs(view-target)<.002) view=target;
  if (phase==='locked' && view>.91 && !seen) {seen=true;refresh();}
  render();
  if (phase==='rolling' || view!==target || spread<1) schedule();
  else lastFrame=0;
}

function begin(byTap) {
  spread=1;
  manual=byTap;
  drive=null;
  restingSince=null;
  phase='rolling';
  seen=false;
  target=0;
  cup.age=cup.quiet=remainder=0;
  if (manual) {audio.unlock();cup.toss();}
  refresh();
  schedule();
}
function change(n) {
  if (phase==='rolling' || n<1 || n>6) return;
  total=n;
  try {localStorage.setItem('webDice.dice',String(n));} catch {}
  cup=new Dice.Cup(n,impact);
  phase='ready';
  seen=false;
  view=target=0;
  refresh();
  render();
}
el('subtract').onclick=()=>change(total-1);
el('add').onclick=()=>change(total+1);
let nudgeTimer;
function nudgeMotion() {
  motion.classList.remove('nudge');
  void motion.offsetWidth;
  motion.classList.add('nudge');
  clearTimeout(nudgeTimer);
  nudgeTimer=setTimeout(()=>motion.classList.remove('nudge'),420);
}
el('cup').onclick=()=>{
  if (!el('cup').disabled) begin(true);
};
document.querySelector('.stage')?.addEventListener('pointerdown',()=>{
  if (motionState==='active') nudgeMotion();
});

function onMotion(event) {
  if (document.hidden || dialog.open) return;
  const now=performance.now();
  const reading=sensor.sample(event,portrait ?? 0,now);
  if (!reading) return;
  if (motionState!=='active') {
    motionState='active';
    refresh();
  }
  if (reading.upright) uprightSince??=now;
  else uprightSince=null;
  const deliberate=reading.shaking && sensor.burst>=90;
  const rearmed=uprightSince!==null && now-uprightSince>120;
  if (now>protectedUntil && ((phase==='ready' && (deliberate || reading.sideways)) ||
      (phase==='locked' && deliberate && rearmed))) begin(false);
  if (manual) return;
  if (phase==='rolling') {
    // Only release the measured forces after a still, upright pause. A small
    // forward tilt during the last bounce can continue that same reveal.
    if (reading.strength>2.4 || !sensor.canReveal) restingSince=null;
    else if (reading.upright) restingSince??=now;
    else if (restingSince!==null && now-restingSince<180) restingSince=null;
    const settling=restingSince!==null && now-restingSince>=180;
    drive=settling ? null : reading;
    lastForce=now;
    schedule();
  } else if (phase==='locked') {
    // Looking from another angle must never alter the outcome.
    if (Math.abs(sensor.tilt-target)>.014) {
      target=sensor.tilt;
      schedule();
    }
  }
}

function stopMotion(reason) {
  clearTimeout(signalTimer);
  window.removeEventListener('devicemotion',onMotion);
  subscribed=false;
  releasePortrait();
  motionState=reason;
  pauseSensor();
  if (phase!=='ready') {
    manual=true;
    target=phase==='locked'?1:0;
    schedule();
  }
  refresh();
}

// Permission alone is not proof of a signal. Check the latest usable sample,
// without resetting a timer at the sensor's frame rate.
function checkSignal() {
  if (document.hidden || dialog.open) return;
  const remaining=sensor.last ? 5000-(performance.now()-sensor.last) : 0;
  if (remaining>0) signalTimer=setTimeout(checkSignal,remaining);
  else stopMotion('retry');
}
function watchSignal() {
  clearTimeout(signalTimer);
  if (!document.hidden && !dialog.open) signalTimer=setTimeout(checkSignal,3500);
}
el('retry').onclick=()=>{
  dialog.close();
  enableMotion();
};
motion.onclick=()=>{
  if (motionState==='denied') return openPanel(false);
  enableMotion();
};
async function enableMotion() {
  if (motionState==='active') return stopMotion('enable');
  if (motion.disabled) return;
  audio.unlock();
  motionState='waiting';
  refresh();
  try {
    if (typeof DeviceMotionEvent.requestPermission==='function' &&
        await DeviceMotionEvent.requestPermission()!=='granted') return stopMotion('denied');
    sensor.sign=0;
    sensor.reset();
    window.addEventListener('devicemotion',onMotion);
    subscribed=true;
    tipShown=false;
    watchSignal();
    lockPortrait();
  } catch (error) {
    stopMotion(error.name==='NotAllowedError' ? 'denied' : 'retry');
  }
}
function pauseSensor() {
  sensor.reset();
  uprightSince=restingSince=null;
  lastForce=0;
  protectedUntil=performance.now()+320;
}
function resumeMotion() {
  pauseSensor();
  if (subscribed) {
    motionState='waiting';
    refresh();
    watchSignal();
  }
}
dialog.addEventListener('close',()=>{
  clearShareFeedback();
  audio.stop();
  if (motionState!=='waiting') resumeMotion();
  else if (subscribed) watchSignal();
});
document.addEventListener('visibilitychange',()=>{
  resumeMotion();
  if (document.hidden) {
    releasePortrait();
    audio.stop();
    cancelAnimationFrame(frame);
    frame=lastFrame=0;
  } else {
    lockPortrait();
    schedule();
  }
});
new ResizeObserver(render).observe(el('cup'));
translate();
render();
