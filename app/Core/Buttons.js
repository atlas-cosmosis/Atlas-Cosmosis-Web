/* Shared button presentation, scoped observation, and branded confirmations. */
(function () {
  'use strict';
  if (window.AtlasButtons && window.AtlasButtons._initialized) return;
  const host = !!document.getElementById('expedition');
  const buttonClasses = ['ac-btn--primary','ac-btn--expedition','ac-btn--quiet','ac-btn--danger','ac-btn--danger-solid','ac-btn--compact','ac-btn--icon'];
  const validRoles = new Set(['primary','expedition','quiet','danger','danger-solid','compact','icon']);
  const excluded = '.themeCard,.supplyCatCard,[data-pick],.planetsPanel,.orbitsUi,.home-orbit,.navigatorUi,.nav,.dots,.journeyGems,.gameUi,.gameScene,.answerGrid,.arcadeCabinet,.arcadeGrid,.missionPatchGrid,.patchGridUi,.patchCard,.switchUi,.modesPanel,.classicGrid,.classicNav,.radioControls,.quickRadio,.settingsGrid,.labExpanded,.cheyExplorer,.prefsPanel > aside,button[data-cat],.tune,.textAction,.catalogPanel nav,.playSlot,#queuePanel,.arcadePoolBtn,#arcadePoolBtn,.expBoothBtn,.poolChip,.poolChipRow';
  const scope = host
    ? '.prefsPanel .detailPanel,.playerPanel,.popUi,.setupView,.compactActionBtn,.actionsPanel,.themeEntry,.libraryUi,.themeActions,.catalogPanel,.settingsPanelUi,.settingsSectionUi,.dialoghead,.experienceDialog,.themePreview,.atlasConfirm,.briefingSlot,.expeditionPageTitle,.arcadeMarquee,.arcadeBriefCard,.shelfHead,.shelfFoot,.settingsActions,.managementAction,.resetActions,.guideUi'
    : '.homeFoot,.atlasConfirm,.missionActions';
  function cleanLabel(button) {
    let text = '';
    for (const node of button.childNodes) {
      if (node.nodeType === 1 && node.classList?.contains('ac-warning')) continue;
      text += node.textContent || '';
    }
    return text.trim().toLowerCase();
  }
  function resolveRole(button) {
    const explicit = button.dataset?.acRole;
    if (explicit && validRoles.has(explicit)) return explicit;
    if (button.id === 'confirmActionBtn') {
      const purge = document.getElementById('purgeActionBtn');
      return (!purge || purge.checked) ? 'danger-solid' : 'danger';
    }
    if (button.matches('[data-reset="factory"]')) return 'danger-solid';
    if (button.matches('[data-reset],[data-action="defaults"],.dangerTone,.dangerActionBtn,[data-discard],.danger')) return 'danger';
    // Legacy fallback classification strictly for untagged controls
    const label = cleanLabel(button);
    if (/factory reset|erase everything/.test(label)) return 'danger-solid';
    if (/^(delete|remove|restore default|reset (all |data|progression))/.test(label)) return 'danger';
    if (button.matches('[data-launch],.homeFoot button[data-lesson]') || /^(begin|continue|resume|launch) (expedition|tutorial)/.test(label)) return 'expedition';
    if (/^about$/.test(label)) return 'quiet';
    if (button.matches('.primary,[data-apply],[data-browse-supplies]') || /^(apply|download|browse online|connect|get themes)/.test(label)) return 'primary';
    if (!label || button.matches('[aria-label]:not(:has(span)):has(svg)')) return 'icon';
    return 'compact';
  }
  function decorate(button) {
    if (!(button instanceof HTMLButtonElement) || button.closest(excluded) || !button.closest(scope)) return;
    const type = resolveRole(button);
    const target = 'ac-btn--' + type;
    if (!button.classList.contains('ac-btn') || !button.classList.contains(target)) {
      button.classList.remove(...buttonClasses);
      button.classList.add('ac-btn', target);
    }
    if (type === 'expedition') {
      const rgb = getComputedStyle(button).backgroundColor.match(/[\d.]+/g)?.slice(0, 3).map(Number);
      if (rgb?.length === 3) {
        const [r, g, b] = rgb.map(v => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
        const luminance = .2126 * r + .7152 * g + .0722 * b;
        button.style.setProperty('--expedition-accent-ink', luminance > .179 ? '#000' : '#fff');
      }
    }
    if ((type === 'danger' || type === 'danger-solid') && !button.classList.contains('iconActionBtn') && !button.querySelector('.ac-warning')) {
      const icon = document.createElement('span');
      icon.className = 'ac-warning';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '⚠';
      button.prepend(icon);
    }
    if (button.matches('[data-visit="supply"],#supplyButton') && !button.querySelector('img')) {
      const icon = document.createElement('img');
      icon.src = window.AtlasNavigatorAssets?.assetFor('supply') || 'Assets/Shared/Navigator/supply.webp';
      icon.alt = '';
      button.prepend(icon);
    }
  }
  function scanSubtree(root) {
    if (!root || root.nodeType !== 1) return;
    if (root instanceof HTMLButtonElement) decorate(root);
    root.querySelectorAll('button').forEach(decorate);
    if (!host) mountBoop(root);
  }
  function refresh(root) {
    scanSubtree(root || document.body || document.documentElement);
  }
  // C10 Subsystem 4: Subtree-scoped MutationObserver queue (avoids full-document rescan on every mutation)
  const pendingRoots = new Set();
  let rafId = 0;
  function flushPending() {
    rafId = 0;
    const batch = [...pendingRoots];
    pendingRoots.clear();
    for (const node of batch) {
      if (node.isConnected) scanSubtree(node);
    }
  }
  function scheduleNode(node) {
    const target = node?.nodeType === 1 ? node : node?.parentElement;
    if (!target) return;
    pendingRoots.add(target);
    if (!rafId) rafId = requestAnimationFrame(flushPending);
  }
  let boopCount = 0;
  let lastBoopAt = 0;
  function motionAllowedForBoop() {
    if (window.AtlasMotionPolicy) {
      const prefs = window.AtlasClient?.getState()?.prefs;
      return !window.AtlasMotionPolicy.isReduced(prefs);
    }
    const prefs = window.AtlasClient?.getState()?.prefs || {};
    const root = document.documentElement;
    if (prefs.motion === false || prefs.calm) return false;
    if (root.dataset.motionMode === 'off' || root.dataset.motionMode === 'reduced') return false;
    if (root.dataset.atlasReduced === 'yes' || root.dataset.reader399Calm === 'yes') return false;
    if (document.body.classList.contains('no-motion')) return false;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  function mountBoop(root) {
    const scopeEl = root || document;
    const imgs = scopeEl.matches?.('.home-orbit > img[alt="Cosmos"]')
      ? [scopeEl]
      : scopeEl.querySelectorAll?.('.home-orbit > img[alt="Cosmos"]') || [];
    imgs.forEach(image => {
      if (image.dataset.boopReady) return;
      image.dataset.boopReady = 'yes';
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', 'Cosmos · boop');
      const boop = () => {
        const now = performance.now();
        if (now - lastBoopAt < 50) return;
        lastBoopAt = now;
        boopCount = (boopCount + 1) % 4;
        if (boopCount !== 0) return;
        if (motionAllowedForBoop()) {
          const orbit = image.parentElement;
          const imageBox = image.getBoundingClientRect();
          const orbitBox = orbit.getBoundingClientRect();
          const blink = document.createElement('span');
          blink.className = 'cosmosBlink';
          blink.setAttribute('aria-hidden', 'true');
          Object.assign(blink.style, {
            left: (imageBox.left - orbitBox.left) + 'px',
            top: (imageBox.top - orbitBox.top) + 'px',
            width: imageBox.width + 'px',
            height: imageBox.height + 'px'
          });
          blink.innerHTML = '<svg viewBox="0 0 360 360" preserveAspectRatio="none"><g fill="#8b694c" stroke="#39291e" stroke-width="2"><path d="M120 164Q137 145 157 162L158 173Q139 190 121 175Z"/><path d="M201 162Q220 145 239 164L238 175Q220 190 201 173Z"/></g><path d="M122 169Q139 181 157 168M202 168Q221 181 238 169" stroke="#32251c" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
          orbit.append(blink);
          blink.addEventListener('animationend', () => blink.remove(), {once: true});
          setTimeout(() => blink.remove(), 700);
        }
        if (window.parent !== window) {
          parent.postMessage({atlasBoop: 'fourth'}, '*');
        }
      };
      image.addEventListener('click', boop);
      image.addEventListener('keydown', event => {
        if (event.repeat) return;
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); boop(); }
      });
    });
  }
  function onToggle(event) {
    const panel = event.target;
    if (panel.matches?.('.settingsCategory') && panel.open) {
      panel.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }
  document.addEventListener('toggle', onToggle, true);

  const attrObserver = new MutationObserver(() => {
    document.querySelectorAll('button.ac-btn--expedition').forEach(b => {
      b.classList.remove('ac-btn');
      scheduleNode(b);
    });
  });
  attrObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['data-atlas-scheme','data-atlas-theme','data-atlas-contrast','data-edition','style']});

  const domObserver = new MutationObserver(records => {
    for (const record of records) {
      for (const added of record.addedNodes) {
        if (added.nodeType === 1) scheduleNode(added);
      }
    }
  });
  domObserver.observe(document.documentElement, {childList: true, subtree: true});

  function trapFocus(container, event) {
    if (event.key !== 'Tab' || !container) return;
    const items = [...container.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')]
      .filter(el => !el.closest('[hidden]') && el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }
  function confirmDialog(options) {
    const previous = document.activeElement;
    return new Promise(resolve => {
      const dialog = document.createElement('dialog');
      dialog.className = 'atlasConfirm';
      const title = document.createElement('h2');
      title.id = 'atlasConfirmTitle';
      title.textContent = options.title || 'Confirm action';
      dialog.setAttribute('aria-labelledby', title.id);
      const body = document.createElement('p');
      body.textContent = options.message;
      const row = document.createElement('div');
      row.className = 'ac-btn-row';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.dataset.acRole = 'compact';
      cancel.className = 'ac-btn ac-btn--compact';
      cancel.textContent = 'Cancel';
      const accept = document.createElement('button');
      accept.type = 'button';
      accept.dataset.acRole = options.danger ? 'danger-solid' : 'primary';
      accept.className = 'ac-btn ' + (options.danger ? 'ac-btn--danger-solid' : 'ac-btn--primary');
      accept.textContent = options.accept || 'Continue';
      if (options.danger) {
        const icon = document.createElement('span');
        icon.className = 'ac-warning';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = '⚠';
        accept.prepend(icon);
      }
      row.append(cancel, accept);
      dialog.append(title, body, row);
      document.body.append(dialog);
      let accepted = false;
      cancel.onclick = () => dialog.close();
      accept.onclick = () => {
        accepted = true;
        if (options.onAccept) options.onAccept();
        dialog.close();
      };
      dialog.addEventListener('keydown', e => trapFocus(dialog, e));
      dialog.addEventListener('close', () => {
        dialog.remove();
        if (previous?.isConnected) previous.focus({preventScroll: true});
        resolve(accepted);
      }, {once: true});
      dialog.showModal();
      cancel.focus();
    });
  }
  function onMessage(event) {
    const frame = document.getElementById('expedition');
    const flight = document.getElementById('flight');
    if (typeof active === 'undefined' || !active || !flight || flight.hidden || event.source !== frame?.contentWindow || event.data?.atlasBoop !== 'fourth') return;
    if (typeof arcadeSound === 'function') arcadeSound('ballWink');
    window.AtlasPatchAward?.('booped-the-snoot');
  }
  if (host) window.addEventListener('message', onMessage);
  window.AtlasButtons = Object.freeze({
    version: '10.0',
    _initialized: true,
    confirm: confirmDialog,
    trapFocus,
    refresh,
    decorate,
    destroy: () => {
      domObserver.disconnect();
      attrObserver.disconnect();
      document.removeEventListener('toggle', onToggle, true);
      if (host) window.removeEventListener('message', onMessage);
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      pendingRoots.clear();
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => refresh(), {once: true});
  else refresh();
})();
