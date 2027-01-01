// Shared lesson reader glossary annotations (top Read Aloud bar removed; built-in per-section speakers remain intact).
(function () {
  if (window.__atlasReaderToolsLoaded) return;
  window.__atlasReaderToolsLoaded = true;

  let popoverEl = null;

  function injectStyles() {
    if (document.getElementById('atlasReaderToolsCss')) return;
    const style = document.createElement('style');
    style.id = 'atlasReaderToolsCss';
    style.textContent = `
      .atlas-gloss-term {
        background: none; border: 0; padding: 0; margin: 0; font: inherit; color: inherit;
        border-bottom: 1.5px dotted var(--accent, #7ce8ff);
        cursor: help; display: inline; border-radius: 2px;
      }
      .atlas-gloss-term:hover, .atlas-gloss-term:focus-visible {
        background: rgba(124, 232, 255, 0.16); outline: none;
      }
      .atlas-gloss-pop {
        position: fixed; z-index: 9999; max-width: min(340px, 90vw);
        background: #0d1630; color: #eef5ff;
        border: 1px solid rgba(132, 224, 255, 0.48);
        border-radius: 14px; padding: 12px 14px;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.58);
        font-size: 0.9rem; line-height: 1.45;
      }
      .atlas-gloss-pop-head {
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; margin-bottom: 6px;
      }
      .atlas-gloss-pop-head strong { color: #8beeff; font-size: 0.96rem; }
      .atlas-gloss-pop-close {
        background: transparent; border: 1px solid rgba(255, 255, 255, 0.25);
        color: #eef5ff; border-radius: 8px; width: 26px; height: 26px;
        cursor: pointer; font-size: 0.82rem; line-height: 1;
      }
      .atlas-gloss-pop p { margin: 0; }
    `;
    document.head.appendChild(style);
  }

  function buildTermMap() {
    const map = new Map();
    const priority = [];
    try {
      const src = (typeof pages !== 'undefined' && Array.isArray(pages)) ? pages
        : (typeof DATA !== 'undefined' && DATA && Array.isArray(DATA.pages)) ? DATA.pages : [];
      const curPage = (typeof idx !== 'undefined' && src[idx]) ? src[idx] : null;
      const addPage = (p, isCur) => {
        if (!p) return;
        if (Array.isArray(p.newTerms)) {
          for (const pair of p.newTerms) {
            if (Array.isArray(pair) && pair[0] && pair[1]) {
              const k = String(pair[0]).trim().toLowerCase();
              if (k.length >= 4 && !map.has(k)) {
                map.set(k, String(pair[1]).trim());
                if (isCur) priority.push(k);
              }
            }
          }
        }
        if (p.title && p.meaning) {
          const k = String(p.title).trim().toLowerCase();
          if (k.length >= 4 && !map.has(k)) {
            map.set(k, String(p.meaning).trim());
            if (isCur) priority.push(k);
          }
        }
      };
      if (curPage) addPage(curPage, true);
      for (const p of src) addPage(p, false);
    } catch (_) {}
    return { map, priority };
  }

  function ensurePopover() {
    if (popoverEl && popoverEl.isConnected) return popoverEl;
    const pop = document.createElement('div');
    pop.id = 'atlasGlossaryPopover';
    pop.className = 'atlas-gloss-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Glossary definition');
    pop.hidden = true;
    pop.innerHTML = '<div class="atlas-gloss-pop-head"><strong id="atlasGlossTitle"></strong><button type="button" class="atlas-gloss-pop-close" aria-label="Close definition">✕</button></div><p id="atlasGlossDef"></p>';
    document.body.appendChild(pop);
    pop.querySelector('.atlas-gloss-pop-close').addEventListener('click', () => { pop.hidden = true; });
    document.addEventListener('click', e => {
      if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.atlas-gloss-term')) {
        pop.hidden = true;
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !pop.hidden) pop.hidden = true;
    });
    popoverEl = pop;
    return pop;
  }

  function showPopover(term, def, anchorEl) {
    const pop = ensurePopover();
    pop.querySelector('#atlasGlossTitle').textContent = term;
    pop.querySelector('#atlasGlossDef').textContent = def;
    pop.hidden = false;
    const rect = anchorEl.getBoundingClientRect();
    const popW = Math.min(340, window.innerWidth * 0.9);
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left));
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow > 130 ? (rect.bottom + 8) : Math.max(12, rect.top - 125);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function annotateGlossary(container) {
    if (!container || container.dataset.atlasGlossDone === '1') return;
    container.dataset.atlasGlossDone = '1';
    const { map: termMap, priority } = buildTermMap();
    if (!termMap.size) return;
    const priSet = new Set(priority);
    const rest = [...termMap.keys()].filter(k => !priSet.has(k)).sort((a, b) => b.length - a.length).slice(0, 120);
    const terms = [...priority.sort((a, b) => b.length - a.length), ...rest];
    const escaped = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp('\\b(' + escaped.join('|') + ')\\b', 'i');
    const seen = new Set();

    container.querySelectorAll('p, li').forEach(el => {
      if (el.closest('button, a, .lessonhead .kicker, .visual-controls')) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue && n.nodeValue.trim().length > 3) nodes.push(n);
      }
      for (const tn of nodes) {
        const m = re.exec(tn.nodeValue);
        if (!m) continue;
        const matched = m[1];
        const key = matched.toLowerCase();
        if (seen.has(key) || !termMap.has(key)) continue;
        seen.add(key);
        const before = tn.nodeValue.slice(0, m.index);
        const after = tn.nodeValue.slice(m.index + matched.length);
        const frag = document.createDocumentFragment();
        if (before) frag.appendChild(document.createTextNode(before));
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'atlas-gloss-term';
        btn.textContent = matched;
        btn.setAttribute('aria-label', 'Definition of ' + matched);
        const defText = termMap.get(key);
        btn.addEventListener('click', ev => {
          ev.stopPropagation();
          showPopover(matched, defText, btn);
        });
        frag.appendChild(btn);
        if (after) frag.appendChild(document.createTextNode(after));
        tn.parentNode.replaceChild(frag, tn);
      }
    });
  }

  function enhanceLessonView() {
    const head = document.querySelector('.lessonhead');
    if (!head) {
      if (popoverEl) popoverEl.hidden = true;
      return;
    }
    injectStyles();
    const layout = document.querySelector('.lessonlayout');
    if (layout) annotateGlossary(layout);
  }

  function startObserver() {
    enhanceLessonView();
    const obs = new MutationObserver(() => enhanceLessonView());
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.body) startObserver();
  else document.addEventListener('DOMContentLoaded', startObserver, { once: true });
})();
