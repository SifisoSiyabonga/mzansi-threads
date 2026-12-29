// Registers the offline helper so Mzansi Threads can be installed as an app,
// and shows an "Install" bar so people don't have to hunt for it in the browser menu.
// Works on Android, iPhone/iPad, Windows, Mac and Linux:
//  - Chrome, Edge, Samsung Internet, Opera: one tap/click installs it.
//  - iPhone/iPad (any browser), Mac Safari, Firefox: the button shows short steps for that device.

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      // Look for a new version when the app is opened again, and every 30 minutes.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
      setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    }).catch((err) => console.warn('Service worker registration failed:', err));
  });

  // When a new version takes over, reload, unless the person is typing.
  const hadVersion = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  const isTyping = () => Array.from(document.querySelectorAll('input, textarea')).some((el) => {
    if (['button', 'submit', 'checkbox', 'radio', 'hidden'].includes(el.type)) return false;
    return el.value !== el.defaultValue || el === document.activeElement;
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadVersion || reloading) return; // the very first install doesn't need a reload
    if (!isTyping()) { reloading = true; window.location.reload(); return; }
    if (document.getElementById('new-version-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'new-version-bar';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:100001;' +
      'background:#B4532E;color:#fff;padding:10px 16px;border-radius:10px;font:600 14px system-ui,sans-serif;' +
      'box-shadow:0 6px 20px rgba(0,0,0,.2);cursor:pointer;max-width:90%;text-align:center;';
    bar.textContent = 'A new version of Mzansi Threads is ready. Tap here to update.';
    bar.addEventListener('click', () => { reloading = true; window.location.reload(); });
    document.body.appendChild(bar);
  });
}

(function () {
  const DISMISS_KEY = 'myTaskInstallDismissedAt';
  const DISMISS_DAYS = 7; // after ✕, stay hidden for a week

  const ua = navigator.userAgent || '';
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  const isIOSChrome = isIOS && /CriOS/i.test(ua);
  const isIOSFirefox = isIOS && /FxiOS/i.test(ua);
  const isIOSEdge = isIOS && /EdgiOS/i.test(ua);
  const isFirefox = /firefox|fxios/i.test(ua);
  const isMacSafari = !isIOS && /Macintosh/i.test(ua) && /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/i.test(ua);
  const isInstalled = window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.navigator.standalone === true;

  function storageGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function storageSet(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } }

  function recentlyDismissed() {
    const at = Number(storageGet(DISMISS_KEY) || 0);
    return at && (Date.now() - at) < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  }

  if (isInstalled || recentlyDismissed()) return;

  let deferredPrompt = null;
  let bar = null;

  function addStyles() {
    if (document.getElementById('install-bar-style')) return;
    const style = document.createElement('style');
    style.id = 'install-bar-style';
    style.textContent = `
      #install-bar { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 99999;
        max-width: 520px; margin: 0 auto; display: flex; align-items: center; gap: 12px;
        background: #fff; color: #1C1A17; border-radius: 14px; padding: 12px 14px;
        box-shadow: 0 8px 28px rgba(28,26,23,.2); font: 14px/1.4 'Nunito Sans', system-ui, sans-serif;
        box-sizing: border-box; animation: install-bar-in .25s ease-out; }
      #install-bar img { width: 42px; height: 42px; border-radius: 10px; flex: 0 0 auto; }
      #install-bar .ib-text { flex: 1 1 auto; min-width: 0; color: #776F64; }
      #install-bar .ib-title { font: 700 15px 'Fraunces', system-ui, sans-serif; color: #1C1A17; display: block; }
      #install-bar .ib-install { flex: 0 0 auto; background: #B4532E; color: #fff; border: none;
        border-radius: 9px; padding: 10px 16px; font: 700 14px system-ui, sans-serif; cursor: pointer; }
      #install-bar .ib-install:hover { background: #93401F; }
      #install-bar .ib-close { flex: 0 0 auto; background: transparent; color: #8A93A3; border: none;
        font-size: 22px; line-height: 1; padding: 4px 6px; cursor: pointer; }
      .ib-share { display: inline-block; width: 16px; height: 16px; vertical-align: -2px; }
      #install-guide { position: fixed; inset: 0; z-index: 100000; background: rgba(28,26,23,.5);
        display: flex; align-items: flex-end; justify-content: center; padding: 12px; box-sizing: border-box;
        font-family: 'Nunito Sans', system-ui, sans-serif; }
      @media (min-width: 700px) { #install-guide { align-items: center; } }
      #install-guide .ig-card { background: #fff; color: #1C1A17; border-radius: 16px; padding: 22px 20px 16px;
        width: 100%; max-width: 420px; box-sizing: border-box; text-align: center;
        box-shadow: 0 12px 36px rgba(0,0,0,.25); animation: install-bar-in .2s ease-out; }
      #install-guide img { width: 60px; height: 60px; border-radius: 14px; }
      #install-guide h2 { font: 700 19px 'Fraunces', system-ui, sans-serif; margin: 10px 0 10px; }
      #install-guide ol { text-align: left; margin: 0 0 12px; padding-left: 22px; font-size: 15px; line-height: 1.5; }
      #install-guide li { margin-bottom: 8px; }
      #install-guide p { font-size: 13px; color: #776F64; margin: 0 0 14px; }
      #install-guide .ig-ok { width: 100%; padding: 12px; background: #B4532E; color: #fff; border: none;
        border-radius: 10px; font: 700 15px system-ui, sans-serif; cursor: pointer; }
      #install-guide .ig-ok:hover { background: #93401F; }
      @keyframes install-bar-in { from { transform: translateY(20px); opacity: 0; } to { transform: none; opacity: 1; } }
    `;
    document.head.appendChild(style);
  }

  function hideBar() {
    if (bar) { bar.remove(); bar = null; }
    if (document.body) document.body.style.paddingBottom = '';
  }

  function dismiss() {
    storageSet(DISMISS_KEY, String(Date.now()));
    hideBar();
  }

  const SHARE_ICON = '<svg class="ib-share" viewBox="0 0 24 24" fill="none" stroke="#B4532E" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/>' +
    '<path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  // The steps for devices where the browser doesn't allow a one-tap install.
  function guideSteps() {
    if (isIOSChrome || isIOSEdge) {
      return [
        'Tap the ' + SHARE_ICON + ' <b>Share</b> button in the address bar.',
        'Scroll down and tap <b>Add to Home Screen</b>.',
        'Tap <b>Add</b>.',
      ];
    }
    if (isIOSFirefox) {
      return [
        'Tap the <b>&#9776;</b> menu at the bottom right, then <b>Share</b>.',
        'Tap <b>Add to Home Screen</b>.',
        'Tap <b>Add</b>.',
      ];
    }
    if (isIOS) {
      return [
        'Tap the ' + SHARE_ICON + ' <b>Share</b> button at the bottom of Safari.',
        'Scroll down and tap <b>Add to Home Screen</b>.',
        'Tap <b>Add</b> at the top right.',
      ];
    }
    if (isAndroid) {
      return [
        'Tap the <b>&#8942;</b> menu at the top right of the browser.',
        'Tap <b>Install app</b> or <b>Add to Home screen</b>.',
        'Tap <b>Install</b> to confirm.',
      ];
    }
    if (isMacSafari) {
      return [
        'In the menu bar at the top of the screen, click <b>File</b>.',
        'Click <b>Add to Dock</b>.',
        'Click <b>Add</b>.',
      ];
    }
    if (isFirefox) {
      return [
        'Firefox on computers can\'t install apps.',
        'Open <b>' + location.host + '</b> in <b>Chrome</b> or <b>Edge</b>.',
        'Click <b>Install</b> on the bar at the bottom.',
      ];
    }
    return [
      'Click the install icon at the right end of the address bar, or open the browser\'s <b>&#8942;</b> menu.',
      'Choose <b>Install Mzansi Threads</b> (in Chrome: <b>Cast, save and share</b> &rarr; <b>Install page as app</b>).',
      'Click <b>Install</b>.',
    ];
  }

  function showGuide() {
    if (document.getElementById('install-guide')) return;
    const where = (isIOS || isAndroid) ? 'home screen' : (isMacSafari ? 'Dock' : 'computer');
    const guide = document.createElement('div');
    guide.id = 'install-guide';
    guide.innerHTML =
      '<div class="ig-card" role="dialog" aria-modal="true" aria-label="How to install Mzansi Threads">' +
      '<img src="/icons/icon-192.png" alt="">' +
      '<h2>Install Mzansi Threads</h2>' +
      '<ol>' + guideSteps().map((s) => '<li>' + s + '</li>').join('') + '</ol>' +
      '<p>The green tick icon will appear on your ' + where + '.</p>' +
      '<button type="button" class="ig-ok">Got it</button>' +
      '</div>';
    const close = () => guide.remove();
    guide.addEventListener('click', (e) => { if (e.target === guide) close(); });
    guide.querySelector('.ig-ok').addEventListener('click', close);
    document.body.appendChild(guide);
  }

  function showBar() {
    if (bar || !document.body) return;
    addStyles();
    const onPhone = isIOS || isAndroid;
    bar = document.createElement('div');
    bar.id = 'install-bar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Install the Mzansi Threads app');
    bar.innerHTML =
      '<img src="/icons/icon-192.png" alt="">' +
      '<div class="ib-text"><span class="ib-title">Install Mzansi Threads</span>' +
      (onPhone ? 'Get the app on your home screen. It\'s free and quick.'
               : 'Use Mzansi Threads as an app on your computer. It\'s free.') + '</div>' +
      '<button type="button" class="ib-install">Install</button>' +
      '<button type="button" class="ib-close" aria-label="Close">&times;</button>';

    bar.querySelector('.ib-close').addEventListener('click', dismiss);

    // One tap where the browser allows it; otherwise show the steps for this device.
    bar.querySelector('.ib-install').addEventListener('click', async () => {
      if (!deferredPrompt) { showGuide(); return; }
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice && choice.outcome === 'accepted') hideBar(); else dismiss();
    });

    document.body.appendChild(bar);
    // Leave room at the bottom so the bar never covers the page's last button.
    document.body.style.paddingBottom = (bar.offsetHeight + 24) + 'px';
  }

  // Chrome, Edge, Samsung Internet, Opera (phones and computers): the browser says it can install.
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event; // from now on, pressing Install installs directly
    if (document.body) showBar(); else window.addEventListener('DOMContentLoaded', showBar);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideBar();
  });

  window.addEventListener('load', () => {
    if (isIOS || isMacSafari || isFirefox) {
      // Apple and Firefox never allow a website to install itself in one tap,
      // so the bar's button shows the short steps for this device instead.
      setTimeout(showBar, 1500);
    } else if (isAndroid) {
      // On Chrome, Edge and Samsung Internet the bar waits for the browser's one-tap install
      // (beforeinstallprompt above), so pressing Install installs straight away.
      // Only if this browser never offers it (for example phones without Google services)
      // do we show the bar with steps after a while.
      setTimeout(() => { if (!deferredPrompt) showBar(); }, 12000);
    }
  });
})();
