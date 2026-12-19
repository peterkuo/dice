'use strict';

const el = id => document.getElementById(id);
const storageKey = 'webDice.language';
const language = el('language');
const dialog = document.querySelector('dialog');
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  labels=t;
  showSound();
  refresh();
  language.value = choice || 'auto';
  for (const id of ['language','help','close','add','subtract']) el(id).setAttribute('aria-label',t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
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
el('help').onclick = () => dialog.showModal();

const draw=makeRenderer(document.querySelector('canvas'));
const sensor=new Dice.Sensor();
const motion=el('motion'), statusLine=el('status');
const touch=navigator.maxTouchPoints>0 || matchMedia('(pointer: coarse)').matches;
motion.hidden=!touch;
motion.parentElement.classList.toggle('withMotion',touch);
// Insecure origins can hide the API entirely. Check the connection first.
const motionBlocked=!window.isSecureContext ? 'needsHttps' :
  !window.DeviceMotionEvent ? 'unsupported' : null;
let motionState=motionBlocked || 'enable';
let signalTimer, subscribed=false;
let total=3;
try { total=Number(localStorage.getItem('webDice.dice')) || 3; } catch {}
if (!Number.isInteger(total) || total<1 || total>6) total=3;
const sound=el('sound'), audio=new DiceAudio.Player(showSound);
try { audio.enabled=localStorage.getItem('webDice.sound')!=='off'; } catch {}
let noticeTimer, hitDelay=0;
function showSound() {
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
sound.onclick=()=>{
  audio.enabled=!audio.enabled;
  try { localStorage.setItem('webDice.sound',audio.enabled?'on':'off'); } catch {}
  showSound();
  if (!audio.enabled) return audio.stop();
  el('soundNotice').textContent=labels.soundHint;
  audio.unlock().then(ok=>{
    if (ok && phase!=='rolling') audio.hit('dice',10);
    else if (!ok) showSound();
  });
};
el('listen').onclick=()=>audio.preview();
function impact(kind,speed,x) {
  if (!dialog.open) audio.hit(kind,speed,x,hitDelay);
}
let cup=new Dice.Cup(total,impact);
let labels, phase='ready';
let view=0, target=0, lastFrame=0, frame=0, remainder=0;
let drive, lastForce=0, uprightSince=null, restingSince=null, manual=false, seen=false, protectedUntil=0;

function refresh() {
  el('count').textContent=total;
  el('subtract').disabled=total<=1 || phase==='rolling';
  el('add').disabled=total>=6 || phase==='rolling';
  const showResult=phase==='locked' && seen;
  motion.dataset.state=motionState;
  motion.disabled=!!motionBlocked || motionState==='waiting';
  const caption=motion.querySelector('span');
  if (caption.textContent!==labels[motionState]) caption.textContent=labels[motionState];
  motion.setAttribute('aria-pressed',String(motionState==='active'));
  motion.title=motionState==='active' ? labels.disable : labels[motionState];
  statusLine.classList.toggle('result',showResult);
  el('cup').setAttribute('aria-label',phase==='locked'&&!seen ? labels.reveal : labels.roll);
  if (showResult) {
    statusLine.textContent=cup.scores().join(' · ');
    return;
  }
  let key='tap';
  if (phase==='rolling') key=manual?'rolling':'stand';
  else if (phase==='locked') key='tilt';
  else if (motionState==='active') key='shake';
  statusLine.textContent=labels[key];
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
    remainder+=elapsed;
    hitDelay=0;
    while (remainder>=Dice.dt) {
      remainder-=Dice.dt;
      const active=(!manual && now-lastForce<100) ? drive : null;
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

function begin(byButton) {
  spread=1;
  manual=byButton;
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
el('roll').onclick=()=>begin(true);
el('cup').onclick=()=>{
  if (phase==='locked' && !seen) {
    manual=true;
    target=1;
    schedule();
  } else begin(true);
};

function onMotion(event) {
  if (document.hidden || dialog.open) return;
  const now=performance.now();
  const reading=sensor.sample(event,screen.orientation?.angle ?? window.orientation ?? 0,now);
  if (!reading) return;
  if (motionState!=='active') {
    motionState='active';
    refresh();
  }
  if (reading.upright) uprightSince??=now;
  else uprightSince=null;
  const deliberate=reading.shaking && sensor.burst>=90;
  if (phase!=='rolling' && now>protectedUntil && deliberate &&
      (phase==='ready' || (uprightSince!==null && now-uprightSince>120))) {
    begin(false);
  }
  if (manual) return;
  if (phase==='rolling') {
    // Once held upright and still, let the dice finish falling even if the
    // player starts lowering the phone before the last small bounces end.
    if (reading.strength>2.4) restingSince=null;
    else if (reading.upright) restingSince??=now;
    const settling=restingSince!==null && now-restingSince>180;
    if (!settling && (reading.strength>1.35 || !reading.upright)) {
      drive=reading;
      lastForce=now;
    }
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
  motionState=reason;
  pauseSensor();
  if (reason==='enable' && phase!=='ready') {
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
motion.onclick=async ()=>{
  if (motionState==='active') return stopMotion('enable');
  if (motion.disabled) return;
  audio.unlock();
  motionState='waiting';
  refresh();
  try {
    if (typeof DeviceMotionEvent.requestPermission==='function' &&
        await DeviceMotionEvent.requestPermission()!=='granted') return stopMotion('denied');
    sensor.reset();
    window.addEventListener('devicemotion',onMotion);
    subscribed=true;
    watchSignal();
  } catch (error) {
    stopMotion(error.name==='NotAllowedError' ? 'denied' : 'retry');
  }
};
function pauseSensor() {
  sensor.reset();
  drive=null;
  uprightSince=null;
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
dialog.addEventListener('close',()=>{audio.stop();resumeMotion();});
document.addEventListener('visibilitychange',()=>{
  resumeMotion();
  if (document.hidden) {
    audio.stop();
    cancelAnimationFrame(frame);
    frame=lastFrame=0;
  } else schedule();
});
new ResizeObserver(render).observe(el('cup'));
translate();
render();
