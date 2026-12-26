'use strict';

function canApplyUpdate() {
  return phase === 'ready' && !['waiting','active'].includes(motionState);
}

const launchParams = new URLSearchParams(location.search);
const fromWebApps = (typeof window !== 'undefined' && window.__fromWebApps === true) ||
  launchParams.get('from') === 'webApps';
if (location.protocol !== 'file:' && (launchParams.get('from') === 'webApps' || launchParams.has('__launch'))) {
  try {
    const cleanUrl = new URL(location.href);
    if (cleanUrl.searchParams.get('from') === 'webApps') cleanUrl.searchParams.delete('from');
    cleanUrl.searchParams.delete('__launch');
    history.replaceState(history.state, '', cleanUrl.href);
  } catch {}
}
const installedMode = !fromWebApps && (navigator.standalone === true ||
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches));
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  // On a first, uncontrolled visit the network has already supplied this page.
  if (!workers.controller) {
    workers.ready.then(reg => reg.active.postMessage(installedMode ? 'prime-installed' : 'prime-browser'))
      .catch(()=>{});
  }
  const hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    hint.textContent = messages[document.documentElement.lang].updates;
    document.getElementById('offlineTools')?.setAttribute('open', '');
  }
  button.hidden = !installedMode;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
        // Only reload while the person who requested the update is still here.
        if (document.visibilityState === 'visible' && document.querySelector('dialog').open &&
            canApplyUpdate()) location.reload();
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}

// Count public page visits only. Keep URL parameters and application data private.
(() => {
  const path = '/dice/';
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html') ||
      window.top !== window.self || !navigator.onLine) return;

  function countVisit() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', countVisit);
    if (!navigator.onLine) return;
    const endpoint = 'https://taione.goatcounter.com/count?p=' + path +
      '&t=dice&rnd=' + Math.random().toString(36).slice(2);
    fetch(endpoint, {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin',
      cache: 'no-store'
    }).catch(() => {}); // A blocked counter must not affect the tool.
  }
  document.addEventListener('visibilitychange', countVisit);
  countVisit();
})();
// End page count.

(() => {
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      !['/dice/', '/dice/index.html'].includes(location.pathname)) return;
  const labels = {
    en: 'Anonymous online page views only — no actions or personal data are recorded.',
    'zh-TW': '僅匿名統計線上造訪次數，不記錄操作與個人資料。',
    'zh-CN': '仅匿名统计在线访问次数，不记录操作与个人数据。',
    ja: 'オンラインの閲覧回数のみを匿名集計し、操作や個人データは記録しません。',
    ko: '온라인 페이지 조회수만 익명으로 집계하며 조작이나 개인 데이터는 기록하지 않습니다.',
    es: 'Solo se cuentan visitas en línea de forma anónima, sin registrar acciones ni datos personales.',
    pt: 'Apenas visitas online anônimas são contadas, sem registrar ações ou dados pessoais.',
    fr: 'Seules les visites en ligne sont comptées de manière anonyme, sans enregistrer vos actions ni vos données.',
    de: 'Es werden nur anonyme Online-Seitenaufrufe gezählt, keine Eingaben oder persönlichen Daten.',
    it: 'Vengono contate solo visite online anonime, senza registrare azioni o dati personali.',
    ru: 'Считаются только анонимные онлайн-просмотры без записи действий и личных данных.',
    tr: 'Yalnızca anonim çevrimiçi sayfa görüntülemeleri sayılır; işlem veya kişisel veri kaydedilmez.',
    ar: 'تُحتسب مشاهدات الصفحة عبر الإنترنت بشكل مجهول فقط دون تسجيل أي إجراءات أو بيانات شخصية.',
    hi: 'केवल अनाम ऑनलाइन पेज व्यू गिने जाते हैं, कोई क्रिया या व्यक्तिगत डेटा सहेजा नहीं जाता।',
    bn: 'শুধুমাত্র বেনামী অনলাইন পৃষ্ঠা দর্শন গণনা করা হয়, কোনো কার্যক্রম বা ব্যক্তিগত তথ্য সংরক্ষণ করা হয় না।',
    id: 'Hanya kunjungan halaman daring anonim yang dihitung, tanpa mencatat tindakan atau data pribadi.',
    vi: 'Chỉ đếm lượt xem trực tuyến ẩn danh, không ghi lại thao tác hay dữ liệu cá nhân.',
    th: 'นับเฉพาะจำนวนการเข้าชมออนไลน์แบบไม่ระบุตัวตน ไม่บันทึกการกระทำหรือข้อมูลส่วนบุคคล'
  };
  function notice() {
    const anchor = document.querySelector('[data-text="privacy"]') || document.getElementById('updateStatus');
    if (!anchor) return;
    const note = document.createElement('small');
    note.className = 'privacy-note';
    note.dir = 'auto';
    function translate() {
      const lang = document.documentElement.lang.replace(/^zh-Hant.*$/, 'zh-TW').replace(/^zh-Hans.*$/, 'zh-CN');
      note.textContent = labels[lang] || labels.en;
    }
    translate();
    anchor.after(note);
    new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice, {once:true});
  else notice();
})();
