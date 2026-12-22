(() => {
  'use strict';

  const DATA = window.SINAAT_DATA || { metadata: {}, chapters: [], footnotes: [] };
  const QUOTES = Array.isArray(window.SINAAT_QUOTES) ? window.SINAAT_QUOTES : [];
  const GLOSSARY = Array.isArray(window.SINAAT_GLOSSARY) ? window.SINAAT_GLOSSARY : [];
  const QUIZ_GROUPS = Array.isArray(window.SINAAT_QUIZ_GROUPS) ? window.SINAAT_QUIZ_GROUPS : [];
  const QUIZ_ITEMS = Array.isArray(window.SINAAT_QUIZ) ? window.SINAAT_QUIZ : [];

  const STORAGE = {
    theme: 'sinaat_theme',
    chapter: 'sinaat_chapter_idx',
    subtopic: 'sinaat_subtopic_idx',
    mode: 'sinaat_display_mode',
    scale: 'sinaat_font_scale',
    bookmarks: 'sinaat_bookmarks',
    quoteFont: 'sinaat_quote_font_mode',
    tasykil: 'sinaat_show_tasykil',
    arVoice: 'sinaat_ar_voice',
    ttsRate: 'sinaat_tts_rate'
  };

  const initialCh = clampChapter(parseInt(localStorage.getItem(STORAGE.chapter) || '0', 10));
  const initialSt = clampSubtopic(initialCh, parseInt(localStorage.getItem(STORAGE.subtopic) || '0', 10));

  const state = {
    chapterIdx: initialCh,
    subtopicIdx: initialSt,
    displayMode: localStorage.getItem(STORAGE.mode) || 'bilingual',
    fontScale: parseFloat(localStorage.getItem(STORAGE.scale) || '1') || 1,
    showTasykil: localStorage.getItem(STORAGE.tasykil) !== '0',
    arVoice: localStorage.getItem(STORAGE.arVoice) || '',
    ttsRate: parseFloat(localStorage.getItem(STORAGE.ttsRate) || '0.95') || 0.95,
    ttsSessionId: 0,
    speakingScope: null, // { type: 'subtopic' | 'quote', id }
    summaryScope: 'chapter',
    quoteFontMode: localStorage.getItem(STORAGE.quoteFont) || 'amiri',
    bookmarks: loadBookmarks(),
    footnoteMap: new Map((DATA.footnotes || []).map((f) => [String(f.id), f]))
  };

  const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;

  function fmtAr(text) {
    const s = String(text || '');
    return state.showTasykil ? s : s.replace(ARABIC_DIACRITICS, '');
  }

  function normalizeSearchText(text) {
    return String(text || '')
      .replace(ARABIC_DIACRITICS, '')
      .replace(/\u0640/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[āĀ]/g, 'a')
      .replace(/[īĪ]/g, 'i')
      .replace(/[ūŪ]/g, 'u')
      .replace(/[ṣṢ]/g, 's')
      .replace(/[ḍḌ]/g, 'd')
      .replace(/[ṭṬ]/g, 't')
      .replace(/[ẓẒ]/g, 'z')
      .replace(/[ḥḤ]/g, 'h')
      .replace(/[‘’'ʻ`]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getVoiceScore(v) {
    const name = (v.name || '').toLowerCase();
    const lang = (v.lang || '').toLowerCase().replace('_', '-');
    const isOnline = /online|natural/.test(name);
    if (/hamed/.test(name) && isOnline) return 1;
    if (/zariyah|salma|shakir|bassel|hamdan|omar|layla/.test(name) && isOnline) return 2;
    if (isOnline) return 3;
    if (/maged|tarik|laila/.test(name)) return 4;
    if (/google/.test(name)) return 5;
    if (/hamed/.test(name)) return 6;
    if (/naayf|zariyah|salma|shakir/.test(name)) return 7;
    if (lang === 'ar-sa') return 8;
    return 9;
  }

  function getArabicVoices() {
    if (!('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices()
      .filter((v) => {
        const lang = (v.lang || '').toLowerCase().replace('_', '-');
        const name = (v.name || '').toLowerCase();
        return lang.startsWith('ar') || /arabic|hamed|zariyah|shakir|naayf|tariq|salma/.test(name);
      })
      .sort((a, b) => getVoiceScore(a) - getVoiceScore(b));
  }

  function pickArabicVoice() {
    const list = getArabicVoices();
    if (!list.length) return null;
    if (state.arVoice) {
      const match = list.find((v) => v.name === state.arVoice);
      if (match) return match;
    }
    return list[0];
  }

  function syncSpeakButtons() {
    const sc = state.speakingScope;
    const subBtn = document.getElementById('btn-speak-subtopic');
    if (subBtn) {
      const on = Boolean(sc && sc.type === 'subtopic');
      subBtn.textContent = on ? '⏹ Henti Bacaan' : '🔊 Dengar Arab';
      subBtn.classList.toggle('speaking', on);
    }
    document.querySelectorAll('[data-speak-quote]').forEach((b) => {
      const on = Boolean(sc && sc.type === 'quote' && String(b.dataset.speakQuote) === String(sc.id));
      b.textContent = on ? '⏹ Henti' : '🔊 Dengar';
      b.classList.toggle('speaking', on);
    });
  }

  const R2_AUDIO_BASE = 'https://pub-b787df2470f24616a37ee7897414a45b.r2.dev/09-sinaat-al-hayah';
  let r2AudioKeys = new Set();
  const ttsAudio = new Audio();
  ttsAudio.preload = 'auto';

  function audioHashKey(raw) {
    const s = String(raw || '').replace(/\s+/g, ' ').trim();
    let h1 = 0x811c9dc5;
    let h2 = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
    }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  async function loadR2AudioManifest() {
    try {
      const resp = await fetch(`${R2_AUDIO_BASE}/manifest.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) return;
      const payload = await resp.json();
      if (payload && Array.isArray(payload.keys)) {
        r2AudioKeys = new Set(payload.keys);
        renderVoiceBar();
      }
    } catch (_) {}
  }

  function stopR2Audio() {
    ttsAudio.onended = null;
    ttsAudio.onerror = null;
    try {
      ttsAudio.pause();
      if (ttsAudio.getAttribute('src')) {
        ttsAudio.removeAttribute('src');
        ttsAudio.load();
      }
    } catch (_) {}
  }

  function stopArabicSpeech() {
    state.ttsSessionId++;
    state.speakingScope = null;
    stopR2Audio();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    syncSpeakButtons();
  }

  function isBasmalahText(text) {
    const plain = String(text || '').replace(ARABIC_DIACRITICS, '').replace(/[^\u0621-\u064A\s]/g, '').trim();
    return plain === 'بسم الله الرحمن الرحيم' || plain === 'بسم الله الرحمان الرحيم';
  }

  function cleanTtsArabic(raw, isOnlineNeural = false) {
    let s = String(raw || '')
      .replace(/[﴿﴾«»•\[\]\u0640\u06D6-\u06ED\u06DD*()]/g, ' ')
      .replace(/\u0671/g, '\u0627')
      .replace(/إِلَ?\u0670ه/g, 'إِلَاه')
      .replace(/\u0649\u0670/g, '\u0649')
      .replace(/([\u064B-\u0650])\u0651/g, '\u0651$1')
      .replace(/\u0627\u0644\u0631\u0651\u064E\u062D\u0652\u0645\u064E?\u0670\u0646([\u064E\u064F\u0650]?)/g, isOnlineNeural ? 'الرَّحْمَن$1' : 'الرَّحْمَان$1')
      .replace(/\u064E?\u0670/g, '\u064E')
      .replace(/\u0627\u064B/g, '\u064B\u0627')
      .replace(/\.{2,}|—|–/g, '، ')
      .replace(/([،؛:؟!.])([^\s])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();

    if (isBasmalahText(s)) {
      s = isOnlineNeural
        ? 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمْ.'
        : 'بِسْمِ اللَّهِ الرَّحْمَانِ الرَّحِيمْ.';
    }

    if (!isOnlineNeural) {
      s = s
        .replace(/\u0629\u064B(?=\s+[\u0621-\u064A])/g, '\u062A\u064B\u0627')
        .replace(/\u0629([\u064E\u064F\u0650\u064C\u064D])(?=\s+[\u0621-\u064A])/g, '\u062A$1');
    }
    return s;
  }

  function splitSpeechChunks(text, isOnlineNeural = false) {
    const clean = cleanTtsArabic(text, isOnlineNeural);
    if (!clean) return [];
    const parts = clean.split(/(?<=[.!?؟،:;])\s+/);
    const out = [];
    for (const p of parts) {
      if (p.length <= 155) {
        out.push(p);
      } else {
        let buf = '';
        for (const w of p.split(' ')) {
          if ((buf + ' ' + w).length > 150) {
            if (buf) out.push(buf.trim());
            buf = w;
          } else {
            buf = buf ? `${buf} ${w}` : w;
          }
        }
        if (buf) out.push(buf.trim());
      }
    }
    return out;
  }

  function speakArabicTexts(texts, scope) {
    const voice = pickArabicVoice();
    const isOnlineNeural = !!(voice && /online|natural/i.test(voice.name || ''));
    const queue = [];
    let hasR2 = false;
    for (const t of (texts || [])) {
      const k = audioHashKey(t);
      if (k && r2AudioKeys.has(k)) {
        hasR2 = true;
        queue.push({ audioUrl: `${R2_AUDIO_BASE}/${k}.mp3`, fallbackText: t });
      } else {
        splitSpeechChunks(t, isOnlineNeural).forEach((c) => queue.push({ text: c }));
      }
    }
    if (!hasR2 && !('speechSynthesis' in window)) {
      showToast('Pelayar ini tidak menyokong bacaan suara Arab.');
      return;
    }
    const synth = ('speechSynthesis' in window) ? window.speechSynthesis : null;
    const wasBusy = synth && (synth.speaking || synth.pending);
    stopArabicSpeech();
    if (!queue.length) {
      showToast('Tiada teks Arab untuk dibacakan di subtajuk ini.');
      return;
    }
    const myId = ++state.ttsSessionId;
    state.speakingScope = scope;
    syncSpeakButtons();

    let idx = 0;
    const next = () => {
      if (myId !== state.ttsSessionId || idx >= queue.length) {
        if (myId === state.ttsSessionId) {
          state.speakingScope = null;
          syncSpeakButtons();
        }
        return;
      }
      const item = queue[idx++];
      if (item.audioUrl) {
        stopR2Audio();
        ttsAudio.src = item.audioUrl;
        ttsAudio.playbackRate = state.ttsRate || 0.95;
        ttsAudio.onended = () => { if (myId === state.ttsSessionId) next(); };
        ttsAudio.onerror = () => {
          if (myId !== state.ttsSessionId) return;
          const fb = item.fallbackText ? splitSpeechChunks(item.fallbackText, isOnlineNeural) : [];
          if (fb.length && synth && getArabicVoices().length) {
            queue.splice(idx, 0, ...fb.map((c) => ({ text: c })));
            next();
            return;
          }
          stopArabicSpeech();
          showToast('Gagal memuat audio Arab dari R2 — semak sambungan internet.');
        };
        const p = ttsAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => { if (ttsAudio.onerror) ttsAudio.onerror(); });
        return;
      }
      if (!synth) { stopArabicSpeech(); return; }
      const chunkText = item.text;
      const u = new SpeechSynthesisUtterance(chunkText);
      if (voice) u.voice = voice;
      u.lang = (voice && voice.lang) ? voice.lang : 'ar-SA';
      u.rate = isBasmalahText(chunkText) ? Math.min(state.ttsRate, 0.88) : state.ttsRate;
      u.onend = next;
      u.onerror = (e) => {
        if (myId !== state.ttsSessionId) return;
        if (e && (e.error === 'canceled' || e.error === 'interrupted')) return;
        stopArabicSpeech();
        showToast('Suara Arab gagal dimainkan. Guna Chrome, Firefox atau Edge (elak Samsung/Mi Browser) & pasang pek Arabic di Tetapan TTS telefon.');
      };
      window.speechSynthesis.speak(u);
    };
    if (queue[0].audioUrl || !wasBusy) { next(); } else { setTimeout(next, 55); }
  }

  function renderVoiceBar() {
    const bar = document.getElementById('ar-voice-bar');
    if (!bar) return;
    const hasR2 = r2AudioKeys.size > 0;
    if ((!('speechSynthesis' in window) && !hasR2) || state.displayMode === 'malay') {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const voices = getArabicVoices();
    const chosen = pickArabicVoice();
    if (!voices.length && !hasR2) {
      bar.innerHTML = '<span>ℹ️ Tip Bacaan Arab: Guna <strong>Chrome</strong>, <strong>Firefox</strong> atau <strong>Edge</strong> (elak <em>Samsung / Mi Browser</em>) &amp; pasang pek <em>Arabic</em> di Tetapan TTS telefon.</span>';
      return;
    }
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Pilih suara Arab');
    if (voices.length) {
      voices.forEach((v) => {
        const opt = document.createElement('option');
        opt.value = v.name;
        opt.textContent = `${v.name.replace(/Microsoft |Online \(Natural\) - /g, '')} (${v.lang})`;
        if (chosen && v.name === chosen.name) opt.selected = true;
        sel.appendChild(opt);
      });
    } else {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = `Audio Awan R2 (Hamed ar-SA · ${r2AudioKeys.size} segmen)`;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', (e) => {
      state.arVoice = e.target.value;
      try { localStorage.setItem(STORAGE.arVoice, state.arVoice); } catch {}
    });

    const rateSel = document.createElement('select');
    rateSel.setAttribute('aria-label', 'Kelajuan bacaan');
    [0.85, 0.95, 1.1].forEach((r) => {
      const opt = document.createElement('option');
      opt.value = String(r);
      opt.textContent = `${r === 0.85 ? 'Perlahan' : r === 0.95 ? 'Biasa' : 'Pantas'} (${r}x)`;
      if (state.ttsRate === r) opt.selected = true;
      rateSel.appendChild(opt);
    });
    rateSel.addEventListener('change', (e) => {
      state.ttsRate = parseFloat(e.target.value) || 0.95;
      try { localStorage.setItem(STORAGE.ttsRate, String(state.ttsRate)); } catch {}
      if (ttsAudio && !ttsAudio.paused) ttsAudio.playbackRate = state.ttsRate;
    });

    bar.innerHTML = '<span>🎙️ <strong>Suara Arab:</strong></span>';
    bar.append(sel, rateSel);
  }

  function clampChapter(idx) {
    if (!DATA.chapters || DATA.chapters.length === 0) return 0;
    if (Number.isNaN(idx) || idx < 0 || idx >= DATA.chapters.length) return 0;
    return idx;
  }

  function clampSubtopic(chIdx, stIdx) {
    const ch = DATA.chapters && DATA.chapters[chIdx];
    if (!ch || !ch.subtopics || ch.subtopics.length === 0) return 0;
    if (Number.isNaN(stIdx) || stIdx < 0 || stIdx >= ch.subtopics.length) return 0;
    return stIdx;
  }

  function loadBookmarks() {
    try {
      const raw = localStorage.getItem(STORAGE.bookmarks);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function saveBookmarks() {
    try {
      localStorage.setItem(STORAGE.bookmarks, JSON.stringify(state.bookmarks));
    } catch {}
    renderBookmarkBadge();
  }

  function showToast(msg) {
    const el = document.getElementById('toast-live');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  /* 1. Theme Handling (light-dark / meta color-scheme synced) */
  const colorMeta = document.querySelector('meta[name="color-scheme"]');
  const darkMql = window.matchMedia('(prefers-color-scheme: dark)');

  function getEffectiveTheme() {
    const content = colorMeta ? colorMeta.content : 'light dark';
    if (content === 'dark') return 'dark';
    if (content === 'light') return 'light';
    return darkMql.matches ? 'dark' : 'light';
  }

  function syncThemeButton() {
    const btn = document.getElementById('btn-theme-toggle');
    const effective = getEffectiveTheme();
    const isDark = effective === 'dark';
    document.documentElement.setAttribute('data-theme', effective);
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', isDark ? 'Tukar ke mod terang' : 'Tukar ke mod gelap');
  }

  function toggleTheme() {
    const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
    const osMatchesNext = (darkMql.matches ? 'dark' : 'light') === next;
    try {
      if (osMatchesNext) {
        localStorage.removeItem(STORAGE.theme);
        if (colorMeta) colorMeta.content = 'light dark';
      } else {
        localStorage.setItem(STORAGE.theme, next);
        if (colorMeta) colorMeta.content = next;
      }
    } catch {}
    document.documentElement.setAttribute('data-theme', next);
    syncThemeButton();
  }

  darkMql.addEventListener('change', syncThemeButton);
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE.theme && colorMeta) {
      colorMeta.content = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark';
      syncThemeButton();
    }
  });

  /* 2. Tabs + hidden="until-found" + beforematch */
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function isTabActive(tabId) {
    const tab = document.getElementById(tabId);
    return tab ? tab.getAttribute('aria-selected') === 'true' : false;
  }

  function activateTab(tabId, focusTab = false) {
    stopArabicSpeech();
    tabs.forEach((tab) => {
      const selected = tab.id === tabId;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panelId = tab.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) {
        if (selected) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', 'until-found');
        }
      }
      if (selected && focusTab) tab.focus();
    });
    if (tabId === 'tab-summary') {
      renderSummary();
    } else if (tabId === 'tab-quiz') {
      renderQuizTab();
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => activateTab(tab.id));
    if (!Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
      tab.addEventListener('keydown', (e) => {
        const idx = tabs.indexOf(tab);
        let next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next >= 0) {
          e.preventDefault();
          activateTab(tabs[next].id, true);
        }
      });
    }
  });

  panels.forEach((panel) => {
    panel.addEventListener('beforematch', () => {
      const ownerId = panel.getAttribute('aria-labelledby');
      if (ownerId) activateTab(ownerId);
    });
  });

  /* 3. Dialog Light-Dismiss Helper */
  const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
  document.querySelectorAll('dialog').forEach((dlg) => {
    if (!supportsClosedBy) {
      dlg.addEventListener('click', (e) => {
        if (e.target !== dlg) return;
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          dlg.close();
        }
      });
    }
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-close-dialog');
      const dlg = id ? document.getElementById(id) : null;
      if (dlg && dlg.open) dlg.close();
    });
  });

  /* 3.1 Peradaban & Ummah Fadhilah Modal */
  window.openPeradabanModal = function () {
    const modal = document.getElementById('modalPeradabanSpotlight');
    if (!modal) return;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  };

  window.closePeradabanModal = function () {
    const modal = document.getElementById('modalPeradabanSpotlight');
    if (!modal) return;
    modal.style.display = 'none';
    document.body.style.overflow = '';
  };

  window.closeDrawer = function () {
    const dlg = document.getElementById('mobile-drawer-dialog');
    if (dlg && dlg.open) dlg.close();
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.closePeradabanModal();
    }
  });

  /* 4. Sidebar & Chapter/Subtopic Navigation */
  function buildChapterNavList(ulEl, closeDrawerOnPick = false) {
    if (!ulEl) return;
    ulEl.innerHTML = '';
    DATA.chapters.forEach((ch, idx) => {
      const li = document.createElement('li');
      li.className = 'chapter-group';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chapter-nav-btn${idx === state.chapterIdx ? ' active' : ''}`;
      btn.dataset.chIdx = String(idx);
      btn.setAttribute('aria-expanded', String(idx === state.chapterIdx));

      const numSpan = document.createElement('span');
      numSpan.className = 'nav-ch-num';
      numSpan.textContent = `${ch.number} (${ch.subtopics.length})`;

      const titleSpan = document.createElement('span');
      titleSpan.className = 'nav-ch-title';
      titleSpan.textContent = ch.title;

      btn.append(numSpan, titleSpan);
      btn.addEventListener('click', () => {
        const isSummary = isTabActive('tab-summary');
        state.summaryScope = 'chapter';
        selectPosition(idx, 0);
        if (!isSummary && !isTabActive('tab-quotes') && !isTabActive('tab-glossary')) {
          activateTab('tab-reader');
        }
        if (closeDrawerOnPick) {
          const dlg = document.getElementById('mobile-drawer-dialog');
          if (dlg && dlg.open) dlg.close();
        }
      });
      li.appendChild(btn);

      if (ch.subtopics && ch.subtopics.length > 0) {
        const subUl = document.createElement('ul');
        subUl.className = 'subtopic-nav-list';
        subUl.dataset.chIdx = String(idx);
        subUl.hidden = idx !== state.chapterIdx;

        ch.subtopics.forEach((st, sIdx) => {
          const sLi = document.createElement('li');
          const sBtn = document.createElement('button');
          sBtn.type = 'button';
          sBtn.className = `subtopic-nav-btn${idx === state.chapterIdx && sIdx === state.subtopicIdx ? ' active' : ''}`;
          sBtn.dataset.chIdx = String(idx);
          sBtn.dataset.stIdx = String(sIdx);
          sBtn.textContent = st.title;
          sBtn.addEventListener('click', () => {
            const isSummary = isTabActive('tab-summary');
            state.summaryScope = 'subtopic';
            selectPosition(idx, sIdx);
            if (!isSummary && !isTabActive('tab-quotes') && !isTabActive('tab-glossary')) {
              activateTab('tab-reader');
            }
            if (closeDrawerOnPick) {
              const dlg = document.getElementById('mobile-drawer-dialog');
              if (dlg && dlg.open) dlg.close();
            }
          });
          sLi.appendChild(sBtn);
          subUl.appendChild(sLi);
        });
        li.appendChild(subUl);
      }

      ulEl.appendChild(li);
    });
  }

  function updateNavHighlight() {
    document.querySelectorAll('.chapter-nav-btn').forEach((btn) => {
      const idx = parseInt(btn.dataset.chIdx || '-1', 10);
      const isAct = idx === state.chapterIdx;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-expanded', String(isAct));
    });
    document.querySelectorAll('.subtopic-nav-list').forEach((subUl) => {
      const idx = parseInt(subUl.dataset.chIdx || '-1', 10);
      subUl.hidden = idx !== state.chapterIdx;
    });
    document.querySelectorAll('.subtopic-nav-btn').forEach((btn) => {
      const cIdx = parseInt(btn.dataset.chIdx || '-1', 10);
      const sIdx = parseInt(btn.dataset.stIdx || '-1', 10);
      btn.classList.toggle('active', cIdx === state.chapterIdx && sIdx === state.subtopicIdx);
    });
  }

  function smartScrollToY(targetY) {
    const clamped = Math.max(0, Math.round(targetY));
    const dist = Math.abs(clamped - window.scrollY);
    window.scrollTo({ top: clamped, behavior: dist > 2200 ? 'instant' : 'smooth' });
  }

  function scrollToReadingTarget(selector = '#reader-content') {
    requestAnimationFrame(() => {
      const header = document.querySelector('.site-header');
      const headerH = header ? header.getBoundingClientRect().height : 96;
      const el = document.querySelector(selector) || document.getElementById('main-content');
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY;
        smartScrollToY(y - headerH - 12);
      } else {
        smartScrollToY(0);
      }
    });
  }

  function goHomeToFrontpage() {
    stopArabicSpeech();
    const dlg = document.getElementById('mobile-drawer-dialog');
    if (dlg && dlg.open) dlg.close();
    activateTab('tab-reader');
    selectPosition(0, 0, { scrollToTop: true });
  }

  function selectPosition(chIdx, stIdx = 0, navOpts = {}) {
    state.chapterIdx = clampChapter(chIdx);
    state.subtopicIdx = clampSubtopic(state.chapterIdx, stIdx);
    try {
      localStorage.setItem(STORAGE.chapter, String(state.chapterIdx));
      localStorage.setItem(STORAGE.subtopic, String(state.subtopicIdx));
    } catch {}
    updateNavHighlight();
    renderReader();
    renderSummary();
    if (navOpts && navOpts.scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (!navOpts || !navOpts.skipScroll) {
      if (isTabActive('tab-summary')) {
        scrollToReadingTarget('#panel-summary');
      } else {
        scrollToReadingTarget('#reader-content');
      }
    }
  }

  function getAdjacentPosition(delta) {
    const ch = DATA.chapters[state.chapterIdx];
    if (!ch) return null;
    if (delta < 0) {
      if (state.subtopicIdx > 0) {
        return { chIdx: state.chapterIdx, stIdx: state.subtopicIdx - 1 };
      }
      if (state.chapterIdx > 0) {
        const prevCh = DATA.chapters[state.chapterIdx - 1];
        return { chIdx: state.chapterIdx - 1, stIdx: Math.max(0, prevCh.subtopics.length - 1) };
      }
      return null;
    }
    if (state.subtopicIdx + 1 < ch.subtopics.length) {
      return { chIdx: state.chapterIdx, stIdx: state.subtopicIdx + 1 };
    }
    if (state.chapterIdx + 1 < DATA.chapters.length) {
      return { chIdx: state.chapterIdx + 1, stIdx: 0 };
    }
    return null;
  }

  /* 5. Reader Rendering with Safe Footnote Buttons & Rich Inline Markup */
  function appendTextWithFootnotes(parentEl, text) {
    const cleanText = String(text || '').replace(/`([^`]*)`/g, '$1').replace(/^\*\s+/, '');
    const pattern = /(\*\*(?!\s)[^*\n]+?(?<!\s)\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|\[\^?\d+\])/g;
    let last = 0;
    let match;

    const pushPlain = (chunk) => {
      const stripped = chunk.replace(/\*/g, '');
      if (stripped) parentEl.appendChild(document.createTextNode(stripped));
    };

    while ((match = pattern.exec(cleanText)) !== null) {
      if (match.index > last) {
        pushPlain(cleanText.slice(last, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = token.slice(2, -2);
        parentEl.appendChild(strong);
      } else if (token.startsWith('*') && token.endsWith('*')) {
        const em = document.createElement('em');
        em.textContent = token.slice(1, -1);
        parentEl.appendChild(em);
      } else {
        const fnMatch = token.match(/(\d+)/);
        if (fnMatch) {
          const fnNum = fnMatch[1];
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fn-ref';
          btn.dataset.fn = fnNum;
          btn.textContent = fnNum;
          btn.setAttribute('aria-label', `Buka nota kaki ${fnNum}`);
          btn.addEventListener('click', () => openFootnote(fnNum));
          parentEl.appendChild(btn);
        }
      }
      last = pattern.lastIndex;
    }
    if (last < cleanText.length) {
      pushPlain(cleanText.slice(last));
    }
  }

  function renderRichBlocks(parentEl, rawText) {
    const lines = String(rawText || '').split(/\r?\n/);
    let currentList = null;
    const flushList = () => {
      if (currentList) {
        parentEl.appendChild(currentList);
        currentList = null;
      }
    };

    lines.forEach((rawLine) => {
      const line = rawLine.replace(/^\s*>\s*/, '').trim();
      if (!line || line === '---' || line === '*>*' || line === '***') {
        flushList();
        return;
      }
      const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
      if (headingMatch) {
        flushList();
        const h4 = document.createElement('h4');
        h4.style.margin = '12px 0 6px';
        h4.style.color = 'var(--accent-primary)';
        appendTextWithFootnotes(h4, headingMatch[1]);
        parentEl.appendChild(h4);
        return;
      }
      const bulletMatch = line.match(/^(?:\*|-|•)\s+(.+)$/);
      if (bulletMatch) {
        if (!currentList || currentList.tagName !== 'UL') {
          flushList();
          currentList = document.createElement('ul');
          currentList.style.margin = '6px 0';
          currentList.style.paddingInlineStart = '20px';
        }
        const li = document.createElement('li');
        appendTextWithFootnotes(li, bulletMatch[1]);
        currentList.appendChild(li);
        return;
      }
      flushList();
      const p = document.createElement('p');
      appendTextWithFootnotes(p, line);
      parentEl.appendChild(p);
    });
    flushList();
  }

  function openFootnote(fnNum) {
    const dlg = document.getElementById('footnote-dialog');
    const titleEl = document.getElementById('fn-dialog-title');
    const bodyEl = document.getElementById('fn-dialog-body');
    if (!dlg || !titleEl || !bodyEl) return;

    const entry = state.footnoteMap.get(String(fnNum));
    titleEl.textContent = `Nota Kaki [${fnNum}]`;
    bodyEl.innerHTML = '';
    const p = document.createElement('p');
    p.style.margin = '0';
    appendTextWithFootnotes(p, entry ? entry.text : 'Penjelasan nota kaki ini tidak ditemui dalam indeks.');
    bodyEl.appendChild(p);
    dlg.showModal();
  }

  function renderReader() {
    stopArabicSpeech();
    const ch = DATA.chapters[state.chapterIdx];
    if (!ch) return;

    document.getElementById('reader-badge').textContent = ch.number;
    document.getElementById('reader-chapter-title').textContent = ch.title;
    document.getElementById('reader-chapter-ar').textContent = fmtAr(ch.title_ar || '');

    const tBtn = document.getElementById('btn-toggle-tasykil');
    if (tBtn) {
      tBtn.hidden = state.displayMode === 'malay';
      tBtn.classList.toggle('active', state.showTasykil);
      tBtn.setAttribute('aria-pressed', String(state.showTasykil));
      tBtn.textContent = state.showTasykil ? 'Tasykil: HIDUP' : 'Tasykil: UJI BACAAN';
    }
    const spkBtn = document.getElementById('btn-speak-subtopic');
    if (spkBtn) spkBtn.hidden = state.displayMode === 'malay';
    loadR2AudioManifest();
    renderVoiceBar();

    const missingBanner = document.getElementById('missing-scan-banner');
    missingBanner.hidden = !String(ch.number).toUpperCase().includes('BAB 6');

    const bmBtn = document.getElementById('btn-bookmark-current');
    const isBm = state.bookmarks.includes(ch.id);
    bmBtn.setAttribute('aria-pressed', String(isBm));
    bmBtn.querySelector('span').textContent = isBm ? 'Ditandai' : 'Tandai Bab';

    const jumpSel = document.getElementById('subtopic-jump');
    jumpSel.innerHTML = '';
    ch.subtopics.forEach((stItem, sIdx) => {
      const opt = document.createElement('option');
      opt.value = String(sIdx);
      opt.textContent = stItem.title;
      jumpSel.appendChild(opt);
    });
    jumpSel.value = String(state.subtopicIdx);

    const container = document.getElementById('reader-content');
    container.innerHTML = '';

    const activeSub = ch.subtopics[state.subtopicIdx];
    const renderList = activeSub ? [activeSub] : [];

    renderList.forEach((st) => {
      const card = document.createElement('article');
      card.className = 'subtopic-card';
      card.id = st.id;

      const headRow = document.createElement('div');
      headRow.className = 'subtopic-heading-row';

      if (state.displayMode !== 'arabic') {
        const h = document.createElement('h2');
        h.className = 'subtopic-heading';
        h.textContent = st.title;
        headRow.appendChild(h);
      }

      if (st.title_ar && (state.displayMode === 'bilingual' || state.displayMode === 'arabic')) {
        const hAr = document.createElement('div');
        hAr.className = 'subtopic-heading-ar';
        hAr.lang = 'ar';
        hAr.dir = 'rtl';
        hAr.textContent = fmtAr(st.title_ar);
        headRow.appendChild(hAr);
      }

      card.appendChild(headRow);

      if (st.kind === 'cover_hero') {
        const dual = document.createElement('div');
        dual.className = 'cover-dual-grid';

        const artBox = document.createElement('div');
        artBox.className = 'cover-art-box';
        const img = document.createElement('img');
        img.src = './images/cover_sinaat.png';
        img.alt = 'Ilustrasi Kulit Rasmi Membina Kehidupan — Ṣinā‘at al-Ḥayāh';
        img.className = 'cover-hero-img';

        const capWrap = document.createElement('div');
        capWrap.className = 'cover-caption-card';
        const capBadge = document.createElement('span');
        capBadge.className = 'pill-tag';
        capBadge.textContent = 'KULIT RASMI BUKU';
        const capTitle = document.createElement('p');
        capTitle.className = 'cover-caption-title';
        capTitle.textContent = 'Membina Kehidupan (Ṣinā‘at al-Ḥayāh)';
        const capSub = document.createElement('p');
        capSub.className = 'cover-caption-sub';
        capSub.textContent = 'Karya Muḥammad Aḥmad al-Rāsyid rahimahullah';
        capWrap.append(capBadge, capTitle, capSub);
        artBox.append(img, capWrap);

        const logicBox = document.createElement('div');
        logicBox.className = 'cover-logic-box';
        const kicker = document.createElement('span');
        kicker.className = 'chapter-kicker';
        kicker.textContent = 'FALSAFAH SENI & HURAIAN LOGIK ILUSTRASI';
        const arHead = document.createElement('p');
        arHead.className = 'cover-logic-ar';
        arHead.lang = 'ar';
        arHead.dir = 'rtl';
        arHead.textContent = 'غِلَافُ الْكِتَابِ وَفَلْسَفَةُ الرُّمُوزِ';

        const listWrap = document.createElement('div');
        listWrap.className = 'cover-logic-list';
        st.paragraphs.forEach((para) => {
          const p = document.createElement('p');
          appendTextWithFootnotes(p, para);
          listWrap.appendChild(p);
        });

        const jumpRow = document.createElement('div');
        jumpRow.className = 'epigraf-jump-row';
        ch.subtopics.slice(1).forEach((targetSt, offsetIdx) => {
          const jBtn = document.createElement('button');
          jBtn.type = 'button';
          jBtn.className = 'epigraf-jump-btn';
          jBtn.textContent = `${targetSt.title} →`;
          jBtn.addEventListener('click', () => {
            selectPosition(state.chapterIdx, offsetIdx + 1);
          });
          jumpRow.appendChild(jBtn);
        });

        logicBox.append(kicker, arHead, listWrap, jumpRow);
        dual.append(artBox, logicBox);
        card.appendChild(dual);
        container.appendChild(card);
        return;
      }

      const grid = document.createElement('div');
      const hasArabic = Array.isArray(st.arabic_paragraphs) && st.arabic_paragraphs.length > 0;
      const isSingle = state.displayMode !== 'bilingual' || !hasArabic;
      grid.className = `bilingual-grid${isSingle ? ' single-col' : ''}`;

  function detectNasKind(rawText) {
    if (rawText.includes('﴿')) return 'AL-QURAN AL-KARIM';
    if (/ﷺ|البخاري|مسلم|الطبراني|أَحْمَد|يَعْقِدُ الشَّيْطَانُ|جَمِيلٌ|إِبِلٍ|أَحَبَّ عَبْدًا|قَيْحًا|أَسْوَدَ|النَّجَّارَ|المَسْجِدَ/.test(rawText)) {
      return 'HADIS NABAWI SAW';
    }
    return 'KATA HIKMAH & SYAIR TOKOH';
  }

  function createNasYellowBox(rawBlock) {
    const box = document.createElement('blockquote');
    box.className = 'nas-yellow-box';

    const content = rawBlock.replace(/^\[\[NAS_BOX\]\]\n?/, '');
    const badge = document.createElement('span');
    badge.className = 'nas-badge';
    badge.textContent = detectNasKind(content);
    box.appendChild(badge);

    const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    lines.forEach((line) => {
      const isArabicLine = /[\u0600-\u06FF]/.test(line) && !/[a-zA-Z]{4,}/.test(line);
      if (isArabicLine) {
        const pAr = document.createElement('p');
        pAr.className = 'nas-ar';
        pAr.lang = 'ar';
        pAr.dir = 'rtl';
        pAr.textContent = line;
        box.appendChild(pAr);
      } else {
        const pTr = document.createElement('p');
        pTr.className = 'nas-trans';
        appendTextWithFootnotes(pTr, line);
        box.appendChild(pTr);
      }
    });

    return box;
  }

  function appendArabicWithYellowBoxes(arCol, rawPara) {
    const trimmed = String(rawPara || '').trim();
    if (!trimmed) return;

    // Jika keseluruhan perenggan Arab adalah nas tunggal (ayat/hadis/syair bertanda)
    if ((trimmed.startsWith('﴿') && trimmed.endsWith('﴾')) || (trimmed.startsWith('«') && trimmed.endsWith('»'))) {
      const box = document.createElement('div');
      box.className = 'nas-yellow-box';
      const badge = document.createElement('span');
      badge.className = 'nas-badge';
      badge.textContent = detectNasKind(trimmed);
      const pAr = document.createElement('p');
      pAr.className = 'nas-ar';
      pAr.textContent = fmtAr(trimmed);
      box.append(badge, pAr);
      arCol.appendChild(box);
      return;
    }

    const displayTrimmed = fmtAr(trimmed);
    const p = document.createElement('p');
    const nasPat = /(﴿[^﴾]+﴾|«[^»]+»)/g;
    let last = 0;
    let m;
    while ((m = nasPat.exec(displayTrimmed)) !== null) {
      if (m.index > last) {
        p.appendChild(document.createTextNode(displayTrimmed.slice(last, m.index)));
      }
      const chip = document.createElement('span');
      chip.className = 'ar-yellow-chip';
      chip.lang = 'ar';
      chip.dir = 'rtl';
      chip.textContent = m[0];
      p.appendChild(chip);
      last = nasPat.lastIndex;
    }
    if (last < displayTrimmed.length) {
      p.appendChild(document.createTextNode(displayTrimmed.slice(last)));
    }
    arCol.appendChild(p);
  }

      if (state.displayMode === 'bilingual' || state.displayMode === 'malay') {
        const msCol = document.createElement('div');
        msCol.className = 'col-malay';
        st.paragraphs.forEach((para) => {
          if (String(para).startsWith('[[NAS_BOX]]')) {
            msCol.appendChild(createNasYellowBox(para));
          } else {
            const p = document.createElement('p');
            appendTextWithFootnotes(p, para);
            msCol.appendChild(p);
          }
        });
        grid.appendChild(msCol);
      }

      if ((state.displayMode === 'bilingual' && hasArabic) || state.displayMode === 'arabic') {
        const arCol = document.createElement('div');
        arCol.className = 'col-arabic';
        arCol.lang = 'ar';
        arCol.dir = 'rtl';
        const arList = hasArabic
          ? st.arabic_paragraphs
          : ['[Huraian falsafah dan ulasan penterjemah dalam bahasa Melayu]'];
        arList.forEach((para) => {
          appendArabicWithYellowBoxes(arCol, para);
        });
        grid.appendChild(arCol);
      }

      card.appendChild(grid);
      container.appendChild(card);
    });

    const prevPos = getAdjacentPosition(-1);
    const nextPos = getAdjacentPosition(1);
    const prevBtn = document.getElementById('btn-prev-item');
    const nextBtn = document.getElementById('btn-next-item');
    const prevTitleEl = document.getElementById('prev-item-title');
    const nextTitleEl = document.getElementById('next-item-title');

    if (prevPos) {
      const pSt = DATA.chapters[prevPos.chIdx].subtopics[prevPos.stIdx];
      prevBtn.disabled = false;
      prevBtn.hidden = false;
      prevTitleEl.textContent = pSt ? pSt.title : DATA.chapters[prevPos.chIdx].title;
    } else {
      prevBtn.disabled = true;
      prevBtn.hidden = true;
      prevTitleEl.textContent = '—';
    }

    if (nextPos) {
      const nSt = DATA.chapters[nextPos.chIdx].subtopics[nextPos.stIdx];
      nextBtn.disabled = false;
      nextBtn.hidden = false;
      nextTitleEl.textContent = nSt ? nSt.title : DATA.chapters[nextPos.chIdx].title;
    } else {
      nextBtn.disabled = true;
      nextBtn.hidden = true;
      nextTitleEl.textContent = '—';
    }
    renderReaderEndQuiz(ch);
  }

  /* 6. Summary Panel */
  function renderSummary() {
    const ch = DATA.chapters[state.chapterIdx];
    const container = document.getElementById('summary-content');
    if (!ch || !container) return;

    // Sync active scope buttons
    document.querySelectorAll('.scope-btn[data-scope]').forEach((b) => {
      b.classList.toggle('active', b.dataset.scope === state.summaryScope);
    });

    const headingEl = document.getElementById('summary-heading');
    const kickerEl = document.querySelector('#panel-summary .chapter-kicker');

    container.innerHTML = '';

    if (state.summaryScope === 'chapter') {
      if (kickerEl) kickerEl.textContent = `${ch.number} · KESELURUHAN KANDUNGAN RINGKASAN`;
      if (headingEl) headingEl.textContent = `${ch.title}`;

      // 1. Kad Rumusan Teras Bab
      const card = document.createElement('article');
      card.className = 'info-card summary-overview-card';

      const badgeSpan = document.createElement('span');
      badgeSpan.className = 'chapter-kicker';
      badgeSpan.textContent = 'TESIS TERAS & RUMUSAN BAB';
      card.appendChild(badgeSpan);

      const h = document.createElement('h3');
      h.style.margin = '8px 0 10px';
      h.textContent = `${ch.number}: ${ch.title}`;
      card.appendChild(h);

      if (ch.title_ar) {
        const ar = document.createElement('p');
        ar.className = 'subtopic-heading-ar';
        ar.style.textAlign = 'left';
        ar.style.marginBottom = '14px';
        ar.textContent = ch.title_ar;
        card.appendChild(ar);
      }

      renderRichBlocks(card, ch.summary || 'Ringkasan terperinci bab.');

      if (ch.kunci_amal) {
        const box = document.createElement('div');
        box.className = 'haraki-box';
        box.style.marginTop = '16px';
        const strong = document.createElement('strong');
        strong.textContent = 'Kunci Amal Haraki: ';
        box.appendChild(strong);
        appendTextWithFootnotes(box, ch.kunci_amal);
        card.appendChild(box);
      }
      container.appendChild(card);

      // 2. Senarai Lengkap Intisari Setiap Subtajuk Dalam Bab Ini
      if (ch.subtopics && ch.subtopics.length > 0) {
        const divider = document.createElement('div');
        divider.className = 'summary-divider';
        divider.innerHTML = `<span class="chapter-kicker">KANDUNGAN LENGKAP SETIAP SUBTAJUK (${ch.subtopics.length})</span>`;
        container.appendChild(divider);

        ch.subtopics.forEach((st, sIdx) => {
          const stCard = document.createElement('article');
          stCard.className = 'info-card summary-subtopic-card';

          const topRow = document.createElement('div');
          topRow.style.display = 'flex';
          topRow.style.justifyContent = 'space-between';
          topRow.style.alignItems = 'baseline';
          topRow.style.flexWrap = 'wrap';
          topRow.style.gap = '8px';
          topRow.style.marginBottom = '8px';

          const stH = document.createElement('h3');
          stH.style.margin = '0';
          stH.textContent = `${sIdx + 1}. ${st.title}`;
          topRow.appendChild(stH);

          if (st.title_ar) {
            const stAr = document.createElement('span');
            stAr.className = 'subtopic-heading-ar';
            stAr.style.fontSize = '1.15rem';
            stAr.textContent = st.title_ar;
            topRow.appendChild(stAr);
          }
          stCard.appendChild(topRow);

          renderRichBlocks(stCard, st.summary || (st.paragraphs && st.paragraphs[0] ? `${st.paragraphs[0].slice(0, 260)}...` : ''));

          // Action row
          const actions = document.createElement('div');
          actions.className = 'summary-card-actions';

          const focusBtn = document.createElement('button');
          focusBtn.type = 'button';
          focusBtn.className = 'chip-btn';
          focusBtn.innerHTML = '<span>🔍 Fokus Subtajuk Ini Sahaja</span>';
          focusBtn.addEventListener('click', () => {
            state.summaryScope = 'subtopic';
            state.subtopicIdx = sIdx;
            selectPosition(state.chapterIdx, sIdx, { skipScroll: true });
            renderSummary();
            scrollToReadingTarget('#panel-summary');
          });

          const readBtn = document.createElement('button');
          readBtn.type = 'button';
          readBtn.className = 'chip-btn';
          readBtn.innerHTML = '<span>📖 Buka Teks Penuh Dwibahasa &rarr;</span>';
          readBtn.addEventListener('click', () => {
            selectPosition(state.chapterIdx, sIdx);
            activateTab('tab-reader');
          });

          actions.append(focusBtn, readBtn);
          stCard.appendChild(actions);

          container.appendChild(stCard);
        });
      }

    } else {
      // Subtopic Specific Mode: HANYA keluarkan ringkasan subtajuk itu sahaja!
      const st = ch.subtopics[state.subtopicIdx] || ch.subtopics[0];
      const sIdx = state.subtopicIdx;

      if (kickerEl) kickerEl.textContent = `${ch.number} · SUBTAJUK ${sIdx + 1} DARIPADA ${ch.subtopics.length}`;
      if (headingEl) headingEl.textContent = `${st.title}`;

      // 1. Selector Bar (Pilih Subtajuk / Kembali ke Keseluruhan Bab)
      const bar = document.createElement('div');
      bar.className = 'summary-subtopic-bar';

      const selectWrap = document.createElement('div');
      selectWrap.style.display = 'flex';
      selectWrap.style.alignItems = 'center';
      selectWrap.style.gap = '8px';
      selectWrap.style.flexWrap = 'wrap';

      const selectLabel = document.createElement('label');
      selectLabel.className = 'font-compare-label';
      selectLabel.textContent = 'Pilih Subtajuk:';
      selectLabel.setAttribute('for', 'summary-subtopic-select');

      const select = document.createElement('select');
      select.id = 'summary-subtopic-select';
      select.className = 'subtopic-select';
      ch.subtopics.forEach((sub, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = `${idx + 1}. ${sub.title}`;
        if (idx === sIdx) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener('change', (e) => {
        const nextIdx = parseInt(e.target.value, 10);
        state.subtopicIdx = nextIdx;
        selectPosition(state.chapterIdx, nextIdx);
        renderSummary();
      });

      selectWrap.append(selectLabel, select);

      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'chip-btn';
      allBtn.innerHTML = '<span>📋 Papar Keseluruhan Bab</span>';
      allBtn.addEventListener('click', () => {
        state.summaryScope = 'chapter';
        renderSummary();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      bar.append(selectWrap, allBtn);
      container.appendChild(bar);

      // 2. Kad Intisari Subtajuk Khusus
      const card = document.createElement('article');
      card.className = 'info-card summary-single-card';
      card.style.borderTop = '3px solid var(--accent-primary)';

      const badgeSpan = document.createElement('span');
      badgeSpan.className = 'chapter-kicker';
      badgeSpan.textContent = `INTISARI KHUSUS SUBTAJUK ${sIdx + 1}`;
      card.appendChild(badgeSpan);

      const h = document.createElement('h3');
      h.style.margin = '8px 0 6px';
      h.style.fontSize = '1.3rem';
      h.textContent = st.title;
      card.appendChild(h);

      if (st.title_ar) {
        const ar = document.createElement('p');
        ar.className = 'subtopic-heading-ar';
        ar.style.textAlign = 'left';
        ar.style.marginBottom = '16px';
        ar.textContent = st.title_ar;
        card.appendChild(ar);
      }

      renderRichBlocks(card, st.summary || (st.paragraphs && st.paragraphs[0] ? `${st.paragraphs[0].slice(0, 320)}...` : 'Ringkasan khusus subtajuk ini sedang dikemaskini.'));

      // 3. Pager Navigasi Antara Subtajuk
      const navRow = document.createElement('div');
      navRow.className = 'summary-pager-row';

      if (sIdx > 0) {
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'pager-card pager-prev';
        prevBtn.style.flex = '1';
        prevBtn.innerHTML = `
          <svg class="pager-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="15 18 9 12 15 6"/></svg>
          <span class="pager-text">
            <span class="pager-kicker">SUBTAJUK SEBELUMNYA</span>
            <span class="pager-title">${ch.subtopics[sIdx - 1].title}</span>
          </span>
        `;
        prevBtn.addEventListener('click', () => {
          selectPosition(state.chapterIdx, sIdx - 1, { skipScroll: true });
          state.summaryScope = 'subtopic';
          renderSummary();
          scrollToReadingTarget('#panel-summary');
        });
        navRow.appendChild(prevBtn);
      }

      if (sIdx < ch.subtopics.length - 1) {
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'pager-card pager-next';
        nextBtn.style.flex = '1';
        nextBtn.innerHTML = `
          <span class="pager-text">
            <span class="pager-kicker">SUBTAJUK SETERUSNYA</span>
            <span class="pager-title">${ch.subtopics[sIdx + 1].title}</span>
          </span>
          <svg class="pager-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="9 18 15 12 9 6"/></svg>
        `;
        nextBtn.addEventListener('click', () => {
          selectPosition(state.chapterIdx, sIdx + 1, { skipScroll: true });
          state.summaryScope = 'subtopic';
          renderSummary();
          scrollToReadingTarget('#panel-summary');
        });
        navRow.appendChild(nextBtn);
      }

      // 4. Action button to open full reader
      const readerAction = document.createElement('div');
      readerAction.style.display = 'flex';
      readerAction.style.justifyContent = 'center';
      readerAction.style.marginTop = '20px';

      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'action-pill';
      readBtn.style.padding = '10px 22px';
      readBtn.style.fontWeight = '700';
      readBtn.style.fontSize = '0.92rem';
      readBtn.style.background = 'var(--accent-primary)';
      readBtn.style.color = '#ffffff';
      readBtn.innerHTML = '<span>📖 Buka &amp; Baca Teks Penuh Subtajuk Ini &rarr;</span>';
      readBtn.addEventListener('click', () => {
        selectPosition(state.chapterIdx, sIdx);
        activateTab('tab-reader');
      });
      readerAction.appendChild(readBtn);

      container.appendChild(card);
      if (navRow.children.length > 0) {
        container.appendChild(navRow);
      }
      container.appendChild(readerAction);
    }
  }

  /* 7. Quotes Panel */
  function initQuoteCategories() {
    const sel = document.getElementById('quotes-filter-cat');
    if (!sel) return;
    const cats = Array.from(new Set(QUOTES.map((q) => q.category).filter(Boolean)));
    cats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      sel.appendChild(opt);
    });
  }

  function renderQuotes() {
    const grid = document.getElementById('quotes-grid');
    const meta = document.getElementById('quotes-count-info');
    if (!grid || !meta) return;

    const cat = document.getElementById('quotes-filter-cat').value;
    const q = normalizeSearchText(document.getElementById('quotes-search').value);

    const filtered = QUOTES.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (!q) return true;
      const hay = normalizeSearchText(`${item.header} ${item.translation} ${item.arabic} ${item.dimensi_haraki} ${item.speaker}`);
      return hay.includes(q);
    });

    meta.textContent = `Menunjukkan ${filtered.length} daripada ${QUOTES.length} mutiara kata hikmah.`;
    grid.innerHTML = '';

    filtered.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = 'info-card';

      const top = document.createElement('div');
      top.className = 'card-meta-row';
      const tag = document.createElement('span');
      tag.className = 'pill-tag';
      tag.textContent = `#${item.number} · ${item.speaker || item.category}`;
      top.append(tag);

      let fontClass = 'font-amiri-style';
      if (state.quoteFontMode === 'almarai') {
        fontClass = 'font-almarai-style';
      } else if (state.quoteFontMode === 'compare') {
        const badge = document.createElement('span');
        if (idx % 2 === 0) {
          fontClass = 'font-almarai-style';
          badge.className = 'quote-font-badge badge-almarai';
          badge.textContent = 'Font 1: Almarai Gold';
        } else {
          fontClass = 'font-amiri-style';
          badge.className = 'quote-font-badge badge-amiri';
          badge.textContent = 'Font 2: Amiri Gold';
        }
        top.append(badge);
      }

      const h = document.createElement('h3');
      h.textContent = item.header;

      const ar = document.createElement('p');
      ar.className = `quote-ar ${fontClass}`;
      ar.lang = 'ar';
      ar.dir = 'rtl';
      ar.textContent = item.arabic;

      const ms = document.createElement('p');
      ms.className = 'quote-ms';
      const cleanMs = String(item.translation || '').trim().replace(/^[""]+|[""]+$/g, '');
      ms.textContent = cleanMs ? `"${cleanMs}"` : '';

      card.append(top, h, ar, ms);

      if (item.dimensi_haraki) {
        const box = document.createElement('div');
        box.className = 'haraki-box';
        const strong = document.createElement('strong');
        strong.textContent = 'Dimensi Haraki: ';
        box.append(strong, document.createTextNode(item.dimensi_haraki));
        card.appendChild(box);
      }

      const actions = document.createElement('div');
      actions.className = 'quote-card-actions';

      const formattedShareText = `${item.arabic}\n\n"${cleanMs}"\n— ${item.speaker || item.category} (Ṣinā‘at al-Ḥayāh)`;

      const btnCopy = document.createElement('button');
      btnCopy.type = 'button';
      btnCopy.className = 'quote-action-btn';
      btnCopy.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Salin</span>';
      btnCopy.addEventListener('click', () => {
        copyQuoteText(formattedShareText, 'Mutiara kata hikmah berjaya disalin.');
      });

      const btnSpeak = document.createElement('button');
      btnSpeak.type = 'button';
      btnSpeak.className = 'quote-action-btn';
      btnSpeak.dataset.speakQuote = String(item.number);
      btnSpeak.textContent = '🔊 Dengar';
      btnSpeak.addEventListener('click', () => {
        if (state.speakingScope?.type === 'quote' && state.speakingScope.id === item.number) {
          stopArabicSpeech();
          return;
        }
        speakArabicTexts([item.arabic], { type: 'quote', id: item.number });
      });

      const btnShare = document.createElement('button');
      btnShare.type = 'button';
      btnShare.className = 'quote-action-btn';
      btnShare.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg><span>Kongsi</span>';
      btnShare.addEventListener('click', () => {
        shareQuoteItem(item, formattedShareText);
      });

      actions.append(btnSpeak, btnCopy, btnShare);
      card.appendChild(actions);

      grid.appendChild(card);
    });
  }

  /* 8. Glossary Panel */
  function initGlossaryCategories() {
    const sel = document.getElementById('glossary-filter-cat');
    if (!sel) return;
    const cats = Array.from(new Set(GLOSSARY.map((g) => g.category).filter(Boolean)));
    cats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      sel.appendChild(opt);
    });
  }

  function renderGlossary() {
    const list = document.getElementById('glossary-grid');
    const meta = document.getElementById('glossary-count-info');
    if (!list || !meta) return;

    const cat = document.getElementById('glossary-filter-cat').value;
    const q = normalizeSearchText(document.getElementById('glossary-search').value);

    const filtered = GLOSSARY.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (!q) return true;
      const hay = normalizeSearchText(`${item.term} ${item.arabic} ${item.malay} ${item.definition} ${item.application}`);
      return hay.includes(q);
    });

    meta.textContent = `Menunjukkan ${filtered.length} daripada ${GLOSSARY.length} istilah konsep.`;
    list.innerHTML = '';

    filtered.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'info-card';

      const top = document.createElement('div');
      top.className = 'card-meta-row';
      const tag = document.createElement('span');
      tag.className = 'pill-tag';
      tag.textContent = `${item.number}. ${item.category}`;
      const src = document.createElement('span');
      src.className = 'results-meta';
      src.textContent = item.source;
      top.append(tag, src);

      const h = document.createElement('h3');
      appendTextWithFootnotes(h, `${item.term} — ${item.malay}`);

      const def = document.createElement('p');
      appendTextWithFootnotes(def, item.definition);

      card.append(top, h, def);

      if (item.application) {
        const box = document.createElement('div');
        box.className = 'haraki-box';
        const strong = document.createElement('strong');
        strong.textContent = 'Aplikasi Dakwah: ';
        box.appendChild(strong);
        appendTextWithFootnotes(box, item.application);
        card.appendChild(box);
      }

      list.appendChild(card);
    });
  }

  /* 9. Bookmarks & Global Search */
  function renderBookmarkBadge() {
    const badge = document.getElementById('bookmark-count');
    if (!badge) return;
    badge.textContent = String(state.bookmarks.length);
    badge.hidden = state.bookmarks.length === 0;
  }

  function openBookmarksModal() {
    const dlg = document.getElementById('bookmarks-dialog');
    const body = document.getElementById('bookmarks-list-body');
    body.innerHTML = '';

    if (state.bookmarks.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'Tiada bab ditandai lagi. Tekan butang "Tandai Bab" pada mana-mana bab untuk menyimpannya di sini.';
      body.appendChild(p);
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'search-results-list';
      state.bookmarks.forEach((id) => {
        const idx = DATA.chapters.findIndex((c) => c.id === id);
        if (idx === -1) return;
        const ch = DATA.chapters[idx];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-hit-btn';
        btn.textContent = `${ch.number}: ${ch.title}`;
        btn.addEventListener('click', () => {
          selectPosition(idx, 0);
          activateTab('tab-reader');
          dlg.close();
        });
        wrap.appendChild(btn);
      });
      body.appendChild(wrap);
    }
    dlg.showModal();
  }

  function runGlobalSearch(rawQuery) {
    const container = document.getElementById('global-search-results');
    const q = normalizeSearchText(rawQuery);
    container.innerHTML = '';
    if (q.length < 2) {
      const p = document.createElement('p');
      p.className = 'results-meta';
      p.textContent = 'Masukkan sekurang-kurangnya 2 aksara untuk mencari.';
      container.appendChild(p);
      return;
    }

    const hits = [];
    DATA.chapters.forEach((ch, idx) => {
      ch.subtopics.forEach((st, stIdx) => {
        const allText = [...st.paragraphs, ...st.arabic_paragraphs].join(' ').replace(/\[\[NAS_BOX\]\]\s*/g, '');
        const normAll = normalizeSearchText(allText);
        const pos = normAll.indexOf(q);
        if (pos !== -1) {
          const strippedDisplay = allText.replace(ARABIC_DIACRITICS, '');
          const start = Math.max(0, pos - 50);
          const snippet = strippedDisplay.slice(start, start + 160);
          hits.push({ type: 'chapter', idx, stIdx, stId: st.id, title: `${ch.number} — ${st.title}`, snippet });
        }
      });
    });

    QUOTES.forEach((item) => {
      if (normalizeSearchText(`${item.header} ${item.translation} ${item.arabic}`).includes(q)) {
        hits.push({
          type: 'quote',
          title: `Mutiara #${item.number}: ${item.header}`,
          snippet: item.translation.slice(0, 150)
        });
      }
    });

    GLOSSARY.forEach((g) => {
      if (normalizeSearchText(`${g.term} ${g.malay} ${g.definition}`).includes(q)) {
        hits.push({
          type: 'glossary',
          title: `Glosari #${g.number}: ${g.term} (${g.malay})`,
          snippet: g.definition.slice(0, 150)
        });
      }
    });

    if (hits.length === 0) {
      const p = document.createElement('p');
      p.className = 'results-meta';
      p.textContent = `Tiada padanan ditemui untuk "${rawQuery}".`;
      container.appendChild(p);
      return;
    }

    hits.slice(0, 30).forEach((hit) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-hit-btn';

      const strong = document.createElement('strong');
      strong.textContent = hit.title;
      const br = document.createElement('br');
      const span = document.createElement('span');
      span.className = 'results-meta';
      span.textContent = `...${hit.snippet}...`;

      btn.append(strong, br, span);
      btn.addEventListener('click', () => {
        document.getElementById('search-dialog').close();
        if (hit.type === 'chapter') {
          selectPosition(hit.idx, hit.stIdx || 0);
          activateTab('tab-reader');
        } else if (hit.type === 'quote') {
          document.getElementById('quotes-search').value = rawQuery;
          renderQuotes();
          activateTab('tab-quotes');
        } else {
          document.getElementById('glossary-search').value = rawQuery;
          renderGlossary();
          activateTab('tab-glossary');
        }
      });
      container.appendChild(btn);
    });
  }

  /* 10. Event Wiring & Bootstrap */
  function applyFontScale(scale) {
    state.fontScale = Math.min(1.4, Math.max(0.85, Number(scale.toFixed(2))));
    document.documentElement.style.setProperty('--reader-font-scale', String(state.fontScale));
    document.getElementById('font-size-label').textContent = `${Math.round(state.fontScale * 100)}%`;
    try {
      localStorage.setItem(STORAGE.scale, String(state.fontScale));
    } catch {}
  }

  let allowProgrammaticCopy = false;

  function copyQuoteText(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopyText(text, successMsg)
      );
    } else {
      fallbackCopyText(text, successMsg);
    }
  }

  function fallbackCopyText(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    allowProgrammaticCopy = true;
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch {
      showToast('Tidak dapat menyalin pada pelayar ini.');
    } finally {
      allowProgrammaticCopy = false;
      ta.remove();
    }
  }

  function shareQuoteItem(item, text) {
    if (navigator.share) {
      navigator.share({
        title: `Mutiara Kata Hikmah #${item.number} — Ṣinā‘at al-Ḥayāh`,
        text
      }).catch((err) => {
        if (err && err.name !== 'AbortError') {
          copyQuoteText(text, 'Teks perkongsian mutiara disalin ke papan keratan.');
        }
      });
    } else {
      copyQuoteText(text, 'Teks perkongsian mutiara disalin ke papan keratan.');
    }
  }

  function enableCopyProtection() {
    const isEditableTarget = (target) =>
      target instanceof Element &&
      Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));

    const isInteractiveQuizTarget = (target) =>
      target instanceof Element &&
      Boolean(target.closest('[draggable="true"], .quiz-match-chip, .quiz-match-slot, .quiz-multi-row, .quiz-fill-select'));

    ['copy', 'cut', 'contextmenu', 'dragstart'].forEach((evt) => {
      document.addEventListener(evt, (e) => {
        if (allowProgrammaticCopy || isEditableTarget(e.target)) return;
        if (evt === 'dragstart' && isInteractiveQuizTarget(e.target)) return;
        e.preventDefault();
        if (evt === 'copy' || evt === 'cut' || evt === 'contextmenu') {
          showToast('Kandungan buku dilindungi hak karya.');
        }
      });
    });

    document.addEventListener('selectstart', (e) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = String(e.key || '').toLowerCase();
      if (['c', 'x', 'a', 's', 'p', 'u'].includes(key)) {
        if ((key === 'c' || key === 'x' || key === 'a') && isEditableTarget(e.target)) {
          return;
        }
        e.preventDefault();
        showToast('Kandungan buku dilindungi hak karya.');
      }
    });
  }

  /* ===== 5-TYPE INTERACTIVE QUIZ & LOCKED SKEMA ENGINE ===== */
  const QUIZ_STORAGE_KEY = 'sinaat_quiz_v2';
  const QUIZ_TYPE_LABELS = {
    single: 'MCQ Tunggal',
    multi: 'MCQ Multi Jawapan',
    match: 'Padanan A - B',
    tf: 'Betul / Salah',
    fill: 'Isi Tempat Kosong'
  };

  let quizState = loadQuizState();
  let readerQuizExpanded = {};
  let readerSchemaOpen = {};
  let quizDragItem = null;

  function defaultQuizState() {
    return {
      groupId: (QUIZ_GROUPS[0] && QUIZ_GROUPS[0].id) || 'g1',
      answers: {},
      multiDraft: {},
      matchDraft: {},
      fillDraft: {},
      schemaOpen: false
    };
  }

  function loadQuizState() {
    const def = defaultQuizState();
    try {
      const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        ...def,
        ...p,
        answers: p.answers || {},
        multiDraft: p.multiDraft || {},
        matchDraft: p.matchDraft || {},
        fillDraft: p.fillDraft || {}
      };
    } catch {
      return def;
    }
  }

  function saveQuizState() {
    try { localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(quizState)); } catch {}
  }

  function escHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getQuizItem(qi) {
    const raw = QUIZ_ITEMS[qi];
    return raw ? { ...raw, qi } : null;
  }

  function getGroupForChapter(ch) {
    const id = String(ch?.id ?? '');
    return QUIZ_GROUPS.find(g => (g.chIds || []).includes(id)) || QUIZ_GROUPS[0] || null;
  }

  function getGroupMeta(groupId) {
    return QUIZ_GROUPS.find(g => g.id === groupId) || { id: groupId, short: groupId, title: groupId };
  }

  function getGroupItems(groupId) {
    return QUIZ_ITEMS.map((item, qi) => ({ ...item, qi })).filter(item => item.groupId === groupId);
  }

  function isSameIntSet(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    const sa = [...new Set(a.map(Number))].sort((x, y) => x - y);
    const sb = [...new Set(b.map(Number))].sort((x, y) => x - y);
    return sa.length === sb.length && sa.every((v, i) => v === sb[i]);
  }

  function hashMatchShuffle(pairs, qi) {
    const indices = pairs.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = (i * 7 + qi * 13 + 3) % (i + 1);
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }
    if (indices.length > 1 && indices.every((v, i) => v === i)) {
      const tmp = indices[0];
      indices[0] = indices[1];
      indices[1] = tmp;
    }
    return indices;
  }

  function isQuizAnswered(item) {
    const ans = quizState.answers[item.qi];
    return ans !== undefined && ans !== null;
  }

  function isQuizCorrect(item) {
    const ans = quizState.answers[item.qi];
    if (ans === undefined || ans === null) return false;
    if (item.type === 'single') return ans === item.ans;
    if (item.type === 'multi') return isSameIntSet(ans, item.ans);
    if (item.type === 'match') {
      return Array.isArray(ans) && item.pairs.length === ans.length && item.pairs.every((_, i) => ans[i] === i);
    }
    if (item.type === 'tf') return ans === item.ans;
    if (item.type === 'fill') {
      return Array.isArray(ans) && item.blanks.every((b, bi) => ans[bi] === b.ans);
    }
    return false;
  }

  function computeGroupStats(groupId) {
    const items = getGroupItems(groupId);
    let answered = 0;
    let correct = 0;
    items.forEach(item => {
      if (isQuizAnswered(item)) answered++;
      if (isQuizCorrect(item)) correct++;
    });
    const total = items.length;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const allDone = total > 0 && answered >= total;
    return { total, answered, correct, pct, allDone, remaining: Math.max(0, total - answered) };
  }

  function computeOverallQuizStats() {
    const total = QUIZ_ITEMS.length;
    let answered = 0;
    let correct = 0;
    QUIZ_ITEMS.forEach((raw, qi) => {
      const item = { ...raw, qi };
      if (isQuizAnswered(item)) answered++;
      if (isQuizCorrect(item)) correct++;
    });
    const pct = total ? Math.round((correct / total) * 100) : 0;
    return { total, answered, correct, pct };
  }

  function getMultiDraft(item) {
    const cur = quizState.multiDraft[item.qi];
    if (Array.isArray(cur)) return [...cur];
    const sub = quizState.answers[item.qi];
    return Array.isArray(sub) ? [...sub] : [];
  }

  function getMatchDraft(item) {
    const cur = quizState.matchDraft[item.qi];
    if (cur && Array.isArray(cur.slots) && cur.slots.length === item.pairs.length) {
      return { slots: [...cur.slots], activeChip: cur.activeChip ?? null };
    }
    const sub = quizState.answers[item.qi];
    if (Array.isArray(sub) && sub.length === item.pairs.length) {
      return { slots: [...sub], activeChip: null };
    }
    return { slots: item.pairs.map(() => null), activeChip: null };
  }

  function getFillDraft(item) {
    const cur = quizState.fillDraft[item.qi];
    if (Array.isArray(cur) && cur.length === item.blanks.length) return [...cur];
    const sub = quizState.answers[item.qi];
    if (Array.isArray(sub) && sub.length === item.blanks.length) return [...sub];
    return item.blanks.map(() => '');
  }

  function renderFillSentence(item, draft, isSubmitted) {
    const text = String((item.parts && item.parts[0]) || '');
    return text.split(/(\[\d+\])/g).map(tok => {
      const m = tok.match(/^\[(\d+)\]$/);
      if (!m) return escHtml(tok);
      const bi = Number(m[1]);
      const blank = item.blanks[bi];
      if (!blank) return '';
      const selVal = draft[bi] !== '' && draft[bi] !== undefined ? Number(draft[bi]) : '';
      let cls = 'quiz-fill-select';
      if (isSubmitted) cls += selVal === blank.ans ? ' is-correct' : ' is-wrong';
      const optsHtml = [`<option value="">-- Pilih --</option>`]
        .concat(blank.opts.map((opt, oi) => `<option value="${oi}" ${selVal === oi ? 'selected' : ''}>${escHtml(opt)}</option>`))
        .join('');
      return `<select class="${cls}" data-fill-q="${item.qi}" data-blank="${bi}" aria-label="Isian ${bi + 1}">${optsHtml}</select>`;
    }).join('');
  }

  function formatSchemaAns(item) {
    if (item.type === 'single') return `<strong>${String.fromCharCode(65 + item.ans)}. ${escHtml(item.opts[item.ans])}</strong>`;
    if (item.type === 'multi') return item.ans.map(i => `<strong>[${String.fromCharCode(65 + i)}] ${escHtml(item.opts[i])}</strong>`).join(', ');
    if (item.type === 'match') return item.pairs.map(p => `<span><strong>${escHtml(p.a)}</strong> → ${escHtml(p.b)}</span>`).join(' • ');
    if (item.type === 'tf') return `<strong>${item.ans ? 'BETUL' : 'SALAH'}</strong>`;
    if (item.type === 'fill') return item.blanks.map((b, bi) => `<span>(${bi + 1}) <strong>${escHtml(b.opts[b.ans])}</strong></span>`).join(' • ');
    return '';
  }

  function renderSchemaCardHtml(groupId, context) {
    const meta = getGroupMeta(groupId);
    const items = getGroupItems(groupId);
    const closeAttr = context === 'tab' ? 'data-quiz-close-tab-schema="1"' : `data-quiz-close-reader-schema="${groupId}"`;
    return `
      <div class="fq-schema-card" role="region" aria-label="Skema Jawapan">
        <div class="fq-schema-head">
          <strong>🔓 Skema Jawapan Rasmi — ${escHtml(meta.title)} (${items.length} Soalan)</strong>
          <button type="button" class="fq-btn" ${closeAttr}>Tutup Skema</button>
        </div>
        ${items.map((item, idx) => `
          <div class="fq-schema-item">
            <div><strong>${idx + 1}. [${escHtml(QUIZ_TYPE_LABELS[item.type] || item.type)}]</strong> ${escHtml(item.q)}</div>
            <div style="margin-top:4px;">Jawapan: ${formatSchemaAns(item)}</div>
            <div style="margin-top:3px;color:var(--ink-muted);"><em>Huraian:</em> ${escHtml(item.exp)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderQuizCardsHtml(items) {
    return items.map((item, idx) => {
      const answered = isQuizAnswered(item);
      const correct = isQuizCorrect(item);
      const submitted = quizState.answers[item.qi];
      let bodyHtml = '';

      if (item.type === 'single') {
        bodyHtml = `<div class="quiz-opts">` + item.opts.map((o, oi) => {
          let cls = 'quiz-opt';
          if (answered) {
            if (oi === item.ans) cls += ' correct';
            else if (oi === submitted) cls += ' wrong';
          }
          return `<button type="button" class="${cls}" data-single-q="${item.qi}" data-opt="${oi}">${String.fromCharCode(65 + oi)}. ${escHtml(o)}</button>`;
        }).join('') + `</div>`;
      } else if (item.type === 'multi') {
        const draft = getMultiDraft(item);
        const rowsHtml = item.opts.map((o, oi) => {
          const checked = draft.includes(oi);
          let cls = 'quiz-multi-row';
          if (answered) {
            if (item.ans.includes(oi)) cls += ' is-correct';
            else if (checked) cls += ' is-wrong';
          }
          return `
            <label class="${cls}">
              <input type="checkbox" data-multi-q="${item.qi}" data-opt="${oi}" ${checked ? 'checked' : ''} />
              <span>${String.fromCharCode(65 + oi)}. ${escHtml(o)}</span>
            </label>
          `;
        }).join('');
        bodyHtml = `
          <div class="quiz-multi-list">${rowsHtml}</div>
          <div class="quiz-actions-row">
            <button type="button" class="fq-btn primary" data-check-multi="${item.qi}">✓ Semak Pilihan</button>
          </div>
        `;
      } else if (item.type === 'match') {
        const draft = getMatchDraft(item);
        const usedSet = new Set(draft.slots.filter(v => v !== null));
        const poolOrder = hashMatchShuffle(item.pairs, item.qi);
        const rowsHtml = item.pairs.map((pair, ai) => {
          const chosenBi = draft.slots[ai];
          let slotCls = 'quiz-match-slot';
          if (answered) slotCls += chosenBi === ai ? ' is-correct' : ' is-wrong';
          const slotInner = chosenBi !== null
            ? `<span><strong>${escHtml(item.pairs[chosenBi].b)}</strong></span>
               <button type="button" class="fq-btn" data-match-clear="${item.qi}" data-slot="${ai}" title="Kosongkan padanan">✕</button>`
            : `<span style="color:var(--ink-muted);">Klik atau seret jawapan B ke sini</span>`;
          const fixHint = answered && chosenBi !== ai
            ? `<div class="quiz-match-fix">✔ Padanan tepat: ${escHtml(pair.b)}</div>`
            : '';
          return `
            <div class="quiz-match-row">
              <div class="quiz-match-a">${ai + 1}. ${escHtml(pair.a)}</div>
              <div class="${slotCls}" data-match-slot="${item.qi}" data-slot="${ai}">
                ${slotInner}
                ${fixHint}
              </div>
            </div>
          `;
        }).join('');
        const chipsHtml = poolOrder.map(bi => {
          const isUsed = usedSet.has(bi);
          const isActive = draft.activeChip === bi;
          return `
            <button type="button" draggable="true" class="quiz-match-chip ${isActive ? 'active' : ''}" data-match-chip="${item.qi}" data-chip="${bi}" ${isUsed ? 'disabled style="opacity:0.45;"' : ''}>
              ${escHtml(item.pairs[bi].b)}
            </button>
          `;
        }).join('');
        bodyHtml = `
          <div class="quiz-match-board">
            ${rowsHtml}
            <div class="quiz-match-pool" aria-label="Pilihan B">${chipsHtml}</div>
          </div>
          <div class="quiz-actions-row">
            <button type="button" class="fq-btn primary" data-check-match="${item.qi}">✓ Semak Padanan</button>
            <button type="button" class="fq-btn" data-reset-match="${item.qi}">↺ Kosongkan</button>
          </div>
        `;
      } else if (item.type === 'tf') {
        const bCls = answered ? (item.ans === true ? 'quiz-tf-btn is-correct' : (submitted === true ? 'quiz-tf-btn is-wrong' : 'quiz-tf-btn')) : 'quiz-tf-btn';
        const sCls = answered ? (item.ans === false ? 'quiz-tf-btn is-correct' : (submitted === false ? 'quiz-tf-btn is-wrong' : 'quiz-tf-btn')) : 'quiz-tf-btn';
        bodyHtml = `
          <div class="quiz-tf-group">
            <button type="button" class="${bCls}" data-tf-q="${item.qi}" data-val="true">✓ BETUL</button>
            <button type="button" class="${sCls}" data-tf-q="${item.qi}" data-val="false">✕ SALAH</button>
          </div>
        `;
      } else if (item.type === 'fill') {
        const draft = getFillDraft(item);
        bodyHtml = `
          <div class="quiz-fill-box">${renderFillSentence(item, draft, answered)}</div>
          <div class="quiz-actions-row">
            <button type="button" class="fq-btn primary" data-check-fill="${item.qi}">✓ Semak Isian</button>
          </div>
        `;
      }

      const expHtml = answered ? `
        <div class="quiz-exp ${correct ? 'ok' : 'err'}">
          <strong>${correct ? '✔ Tepat!' : '✘ Kurang tepat.'}</strong> ${escHtml(item.exp)}
        </div>
      ` : '';

      return `
        <article class="quiz-card" data-quiz-card="${item.qi}">
          <div class="quiz-card-top">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
              <span class="quiz-qnum">Soalan ${idx + 1}</span>
              <span class="quiz-type-badge">${escHtml(QUIZ_TYPE_LABELS[item.type] || item.type)}</span>
            </div>
            <span class="quiz-topic-tag">${escHtml(item.topic || '')}</span>
          </div>
          <div class="quiz-qtext">${escHtml(item.q)}</div>
          ${bodyHtml}
          ${expHtml}
        </article>
      `;
    }).join('');
  }

  function openQuizLockModal(groupId) {
    const meta = getGroupMeta(groupId);
    const st = computeGroupStats(groupId);
    const pctDone = st.total ? Math.round((st.answered / st.total) * 100) : 0;
    const dlg = document.getElementById('quizLockModal');
    const body = document.getElementById('quizLockModalBody');
    if (!dlg || !body) return;
    body.innerHTML = `
      <p style="margin:0 0 12px;">
        Skema Jawapan untuk <strong>${escHtml(meta.title)}</strong> dikunci terlebih dahulu sehingga semua <strong>${st.total} soalan</strong> dijawab.
        Kemajuan anda: <strong>${st.answered} / ${st.total}</strong> (${st.remaining} soalan lagi berbaki).
      </p>
      <div class="fq-lock-bar-wrap" style="margin-bottom:14px;"><div class="fq-lock-bar" style="width:${pctDone}%"></div></div>
      <div style="display:flex;justify-content:flex-end;">
        <button type="button" class="fq-btn primary" id="confirmLockModalBtn">Teruskan Menjawab</button>
      </div>
    `;
    body.querySelector('#confirmLockModalBtn')?.addEventListener('click', () => dlg.close());
    dlg.showModal();
  }

  function resetGroupQuiz(groupId) {
    getGroupItems(groupId).forEach(item => {
      delete quizState.answers[item.qi];
      delete quizState.multiDraft[item.qi];
      delete quizState.matchDraft[item.qi];
      delete quizState.fillDraft[item.qi];
    });
    if (groupId === quizState.groupId) quizState.schemaOpen = false;
    readerSchemaOpen[groupId] = false;
    saveQuizState();
    renderAllQuizViews();
  }

  function bindQuizDelegation(rootEl) {
    if (!rootEl || rootEl.dataset.quizBound === '1') return;
    rootEl.dataset.quizBound = '1';

    rootEl.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const singleBtn = target.closest('[data-single-q]');
      if (singleBtn) {
        quizState.answers[Number(singleBtn.dataset.singleQ)] = Number(singleBtn.dataset.opt);
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const multiBtn = target.closest('[data-check-multi]');
      if (multiBtn) {
        const qi = Number(multiBtn.dataset.checkMulti);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = getMultiDraft(item);
        if (!draft.length) { showToast('Sila pilih sekurang-kurangnya satu jawapan.'); return; }
        quizState.answers[qi] = [...draft].sort((a, b) => a - b);
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const chipBtn = target.closest('[data-match-chip]');
      if (chipBtn) {
        const qi = Number(chipBtn.dataset.matchChip);
        const chipIdx = Number(chipBtn.dataset.chip);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = getMatchDraft(item);
        draft.activeChip = draft.activeChip === chipIdx ? null : chipIdx;
        quizState.matchDraft[qi] = draft;
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const clearBtn = target.closest('[data-match-clear]');
      if (clearBtn) {
        const qi = Number(clearBtn.dataset.matchClear);
        const slotIdx = Number(clearBtn.dataset.slot);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = getMatchDraft(item);
        draft.slots[slotIdx] = null;
        quizState.matchDraft[qi] = draft;
        delete quizState.answers[qi];
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const slotBox = target.closest('[data-match-slot]');
      if (slotBox) {
        const qi = Number(slotBox.dataset.matchSlot);
        const slotIdx = Number(slotBox.dataset.slot);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = getMatchDraft(item);
        if (draft.activeChip !== null) {
          draft.slots = draft.slots.map(v => (v === draft.activeChip ? null : v));
          draft.slots[slotIdx] = draft.activeChip;
          draft.activeChip = null;
          quizState.matchDraft[qi] = draft;
          delete quizState.answers[qi];
          saveQuizState();
          renderAllQuizViews();
        }
        return;
      }

      const checkMatchBtn = target.closest('[data-check-match]');
      if (checkMatchBtn) {
        const qi = Number(checkMatchBtn.dataset.checkMatch);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = getMatchDraft(item);
        if (draft.slots.some(v => v === null)) { showToast('Sila lengkapkan semua padanan A → B terlebih dahulu.'); return; }
        quizState.answers[qi] = [...draft.slots];
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const resetMatchBtn = target.closest('[data-reset-match]');
      if (resetMatchBtn) {
        const qi = Number(resetMatchBtn.dataset.resetMatch);
        const item = getQuizItem(qi);
        if (!item) return;
        quizState.matchDraft[qi] = { slots: item.pairs.map(() => null), activeChip: null };
        delete quizState.answers[qi];
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const tfBtn = target.closest('[data-tf-q]');
      if (tfBtn) {
        quizState.answers[Number(tfBtn.dataset.tfQ)] = tfBtn.dataset.val === 'true';
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const fillBtn = target.closest('[data-check-fill]');
      if (fillBtn) {
        const qi = Number(fillBtn.dataset.checkFill);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = getFillDraft(item);
        if (draft.some(v => v === '' || v === null || v === undefined)) { showToast('Sila isi semua tempat kosong sebelum menyemak.'); return; }
        quizState.answers[qi] = draft.map(Number);
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const closeTabSchema = target.closest('[data-quiz-close-tab-schema]');
      if (closeTabSchema) {
        quizState.schemaOpen = false;
        saveQuizState();
        renderAllQuizViews();
        return;
      }

      const closeReaderSchema = target.closest('[data-quiz-close-reader-schema]');
      if (closeReaderSchema) {
        readerSchemaOpen[closeReaderSchema.dataset.quizCloseReaderSchema] = false;
        renderAllQuizViews();
      }
    });

    rootEl.addEventListener('change', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const multiChk = target.closest('[data-multi-q]');
      if (multiChk && multiChk instanceof HTMLInputElement) {
        const qi = Number(multiChk.dataset.multiQ);
        const opt = Number(multiChk.dataset.opt);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = new Set(getMultiDraft(item));
        if (multiChk.checked) draft.add(opt);
        else draft.delete(opt);
        quizState.multiDraft[qi] = [...draft];
        delete quizState.answers[qi];
        saveQuizState();
        return;
      }

      const fillSel = target.closest('[data-fill-q]');
      if (fillSel && fillSel instanceof HTMLSelectElement) {
        const qi = Number(fillSel.dataset.fillQ);
        const bi = Number(fillSel.dataset.blank);
        const item = getQuizItem(qi);
        if (!item) return;
        const draft = getFillDraft(item);
        draft[bi] = fillSel.value === '' ? '' : Number(fillSel.value);
        quizState.fillDraft[qi] = draft;
        delete quizState.answers[qi];
        saveQuizState();
      }
    });

    rootEl.addEventListener('dragstart', (e) => {
      const chip = e.target instanceof Element ? e.target.closest('[data-match-chip]') : null;
      if (!chip) return;
      quizDragItem = { qi: Number(chip.dataset.matchChip), chip: Number(chip.dataset.chip) };
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(chip.dataset.chip));
      }
    });

    rootEl.addEventListener('dragover', (e) => {
      if (e.target instanceof Element && e.target.closest('[data-match-slot]')) e.preventDefault();
    });

    rootEl.addEventListener('drop', (e) => {
      const slot = e.target instanceof Element ? e.target.closest('[data-match-slot]') : null;
      if (!slot || !quizDragItem) return;
      e.preventDefault();
      const qi = Number(slot.dataset.matchSlot);
      if (quizDragItem.qi !== qi) return;
      const slotIdx = Number(slot.dataset.slot);
      const item = getQuizItem(qi);
      if (!item) return;
      const draft = getMatchDraft(item);
      draft.slots = draft.slots.map(v => (v === quizDragItem.chip ? null : v));
      draft.slots[slotIdx] = quizDragItem.chip;
      draft.activeChip = null;
      quizState.matchDraft[qi] = draft;
      delete quizState.answers[qi];
      quizDragItem = null;
      saveQuizState();
      renderAllQuizViews();
    });
  }

  function renderQuizTab() {
    const scorePill = document.getElementById('quizScorePill');
    const dash = document.getElementById('quizDashboard');
    const activeMetaEl = document.getElementById('quizActiveMeta');
    const schemaBtn = document.getElementById('btnQuizSchemaToggle');
    const schemaBox = document.getElementById('quizSchemaBox');
    const container = document.getElementById('quizContainer');
    if (!container) return;

    const ov = computeOverallQuizStats();
    if (scorePill) scorePill.textContent = `Keseluruhan: ${ov.correct} / ${ov.total} (${ov.pct}%)`;

    if (dash) {
      dash.innerHTML = QUIZ_GROUPS.map(g => {
        const st = computeGroupStats(g.id);
        const isAct = g.id === quizState.groupId;
        const barW = st.total ? Math.round((st.answered / st.total) * 100) : 0;
        return `
          <button type="button" class="fq-dash-card ${isAct ? 'active' : ''}" data-quiz-group="${g.id}">
            <div class="fq-dash-top">
              <span class="fq-dash-title">${escHtml(g.short)}</span>
              <span class="fq-dash-pct">${st.correct}/${st.total} (${st.pct}%)</span>
            </div>
            <div class="fq-dash-sub">Dijawab: ${st.answered}/${st.total} • ${st.allDone ? '🔓 Terbuka' : '🔒 Dikunci'}</div>
            <div class="fq-bar-wrap"><div class="fq-bar-fill" style="width:${barW}%"></div></div>
          </button>
        `;
      }).join('');
      dash.querySelectorAll('[data-quiz-group]').forEach(btn => {
        btn.addEventListener('click', () => {
          quizState.groupId = btn.dataset.quizGroup;
          quizState.schemaOpen = false;
          saveQuizState();
          renderAllQuizViews();
        });
      });
    }

    const gid = quizState.groupId;
    const meta = getGroupMeta(gid);
    const items = getGroupItems(gid);
    const st = computeGroupStats(gid);

    if (schemaBtn) {
      if (st.allDone) {
        schemaBtn.className = quizState.schemaOpen ? 'fq-btn primary' : 'fq-btn';
        schemaBtn.setAttribute('aria-disabled', 'false');
        schemaBtn.textContent = quizState.schemaOpen ? 'Tutup Skema Jawapan' : '🔓 Buka Skema Jawapan';
      } else {
        schemaBtn.className = 'fq-btn is-locked';
        schemaBtn.setAttribute('aria-disabled', 'true');
        schemaBtn.textContent = `🔒 Skema Jawapan (${st.answered}/${st.total})`;
      }
    }

    if (activeMetaEl) {
      activeMetaEl.innerHTML = `
        <div>
          <strong>${escHtml(meta.title)}</strong>
          <div style="font-size:0.84rem;color:var(--ink-muted);">Kemajuan: <strong>${st.answered}/${st.total}</strong> dijawab · Skor: <strong>${st.correct}/${st.total} (${st.pct}%)</strong></div>
        </div>
        <div class="fq-head-actions">
          <button type="button" class="fq-btn" id="resetActiveQuizGroupBtn">🔄 Reset Set Ini</button>
        </div>
      `;
      activeMetaEl.querySelector('#resetActiveQuizGroupBtn')?.addEventListener('click', () => resetGroupQuiz(gid));
    }

    if (schemaBox) {
      if (st.allDone && quizState.schemaOpen) {
        schemaBox.innerHTML = renderSchemaCardHtml(gid, 'tab');
        schemaBox.hidden = false;
      } else {
        schemaBox.innerHTML = '';
        schemaBox.hidden = true;
      }
    }

    container.innerHTML = renderQuizCardsHtml(items);
    bindQuizDelegation(container);
  }

  function renderReaderEndQuiz(ch) {
    const mount = document.getElementById('reader-end-quiz');
    if (!mount || !ch) return;
    const g = getGroupForChapter(ch);
    if (!g) { mount.innerHTML = ''; return; }
    const items = getGroupItems(g.id);
    const st = computeGroupStats(g.id);
    const isLastSubtopic = state.subtopicIdx >= (ch.subtopics?.length || 1) - 1;
    const expanded = readerQuizExpanded[g.id] !== undefined ? readerQuizExpanded[g.id] : isLastSubtopic;
    const schemaOpen = Boolean(st.allDone && readerSchemaOpen[g.id]);

    mount.innerHTML = `
      <section class="chapter-end-quiz-box" data-reader-quiz-group="${g.id}" aria-label="Kuiz Tamat Bab">
        <div class="chapter-end-quiz-head">
          <div>
            <span class="quiz-qnum">UJIAN PENGUKUHAN TAMAT BAB · 5 JENIS SOALAN</span>
            <h3>${escHtml(g.title)}</h3>
            <p>Dijawab: <strong>${st.answered}/${st.total}</strong> · Skor: <strong>${st.correct}/${st.total} (${st.pct}%)</strong></p>
          </div>
          <div class="fq-head-actions">
            <button type="button" class="fq-btn" data-rq-toggle="${g.id}">${expanded ? '▲ Tutup Soalan' : `📝 Jawab Soalan (${st.total})`}</button>
            <button type="button" class="fq-btn ${st.allDone ? (schemaOpen ? 'primary' : '') : 'is-locked'}" data-rq-schema="${g.id}" aria-disabled="${st.allDone ? 'false' : 'true'}">${st.allDone ? (schemaOpen ? 'Tutup Skema' : '🔓 Skema Jawapan') : `🔒 Skema (${st.answered}/${st.total})`}</button>
            <button type="button" class="fq-btn primary" data-rq-open-tab="${g.id}">📊 Tab Kuiz</button>
          </div>
        </div>
        ${expanded ? `<div style="margin-top:14px;">${schemaOpen ? renderSchemaCardHtml(g.id, 'reader') : ''}<div class="fq-list">${renderQuizCardsHtml(items)}</div></div>` : ''}
      </section>
    `;

    mount.querySelector('[data-rq-toggle]')?.addEventListener('click', () => {
      readerQuizExpanded[g.id] = !expanded;
      renderAllQuizViews();
    });
    mount.querySelector('[data-rq-schema]')?.addEventListener('click', () => {
      if (!st.allDone) { openQuizLockModal(g.id); return; }
      readerSchemaOpen[g.id] = !readerSchemaOpen[g.id];
      readerQuizExpanded[g.id] = true;
      renderAllQuizViews();
    });
    mount.querySelector('[data-rq-open-tab]')?.addEventListener('click', () => {
      quizState.groupId = g.id;
      saveQuizState();
      activateTab('tab-quiz', true);
      renderQuizTab();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    bindQuizDelegation(mount);
  }

  function renderAllQuizViews() {
    const keepY = window.scrollY;
    renderQuizTab();
    const ch = DATA.chapters[state.chapterIdx];
    if (ch) renderReaderEndQuiz(ch);
    requestAnimationFrame(() => {
      if (Math.abs(window.scrollY - keepY) > 2) window.scrollTo({ top: keepY, behavior: 'instant' });
    });
  }

  function init() {
    enableCopyProtection();
    syncThemeButton();
    applyFontScale(state.fontScale);
    renderBookmarkBadge();

    document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);
    document.getElementById('btn-mobile-drawer').addEventListener('click', () => {
      document.getElementById('mobile-drawer-dialog').showModal();
    });
    document.getElementById('btn-open-bookmarks').addEventListener('click', openBookmarksModal);
    document.getElementById('btn-open-search').addEventListener('click', () => {
      const dlg = document.getElementById('search-dialog');
      dlg.showModal();
      document.getElementById('global-search-input').focus();
    });
    document.getElementById('global-search-input').addEventListener('input', (e) => {
      runGlobalSearch(e.target.value);
    });

    document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === state.displayMode);
      btn.addEventListener('click', () => {
        state.displayMode = btn.dataset.mode;
        try {
          localStorage.setItem(STORAGE.mode, state.displayMode);
        } catch {}
        document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => {
          b.classList.toggle('active', b.dataset.mode === state.displayMode);
        });
        renderReader();
      });
    });

    document.getElementById('btn-font-dec').addEventListener('click', () => applyFontScale(state.fontScale - 0.1));
    document.getElementById('btn-font-inc').addEventListener('click', () => applyFontScale(state.fontScale + 0.1));

    document.getElementById('subtopic-jump').addEventListener('change', (e) => {
      selectPosition(state.chapterIdx, parseInt(e.target.value, 10) || 0);
    });

    document.getElementById('btn-bookmark-current').addEventListener('click', () => {
      const ch = DATA.chapters[state.chapterIdx];
      if (!ch) return;
      const idx = state.bookmarks.indexOf(ch.id);
      if (idx === -1) {
        state.bookmarks.push(ch.id);
        showToast(`${ch.number} ditambah ke penanda.`);
      } else {
        state.bookmarks.splice(idx, 1);
        showToast(`${ch.number} dikeluarkan daripada penanda.`);
      }
      saveBookmarks();
      renderReader();
    });

    document.getElementById('btn-prev-item').addEventListener('click', () => {
      const p = getAdjacentPosition(-1);
      if (p) selectPosition(p.chIdx, p.stIdx);
    });
    document.getElementById('btn-next-item').addEventListener('click', () => {
      const n = getAdjacentPosition(1);
      if (n) selectPosition(n.chIdx, n.stIdx);
    });
    document.querySelectorAll('.js-home-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        goHomeToFrontpage();
      });
    });
    const brandGroup = document.querySelector('.brand-group');
    const mobileDrawerBtn = document.getElementById('btn-mobile-drawer');
    if (brandGroup) {
      brandGroup.style.cursor = 'pointer';
      brandGroup.addEventListener('click', (e) => {
        if (mobileDrawerBtn && (e.target === mobileDrawerBtn || mobileDrawerBtn.contains(e.target))) return;
        goHomeToFrontpage();
      });
    }

    document.getElementById('btn-toggle-tasykil')?.addEventListener('click', () => {
      state.showTasykil = !state.showTasykil;
      try { localStorage.setItem(STORAGE.tasykil, state.showTasykil ? '1' : '0'); } catch {}
      renderReader();
      showToast(state.showTasykil ? 'Tasykil penuh (berbaris) diaktifkan.' : 'Mod Uji Bacaan (tanpa baris) diaktifkan.');
    });

    document.getElementById('btn-speak-subtopic')?.addEventListener('click', () => {
      if (state.speakingScope?.type === 'subtopic') {
        stopArabicSpeech();
        return;
      }
      const ch = DATA.chapters[state.chapterIdx];
      const st = ch?.subtopics[state.subtopicIdx];
      if (!st) return;
      const arTexts = [st.title_ar || '', ...(st.arabic_paragraphs || [])].filter(Boolean);
      speakArabicTexts(arTexts, { type: 'subtopic', id: state.subtopicIdx });
    });

    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !isTabActive('tab-reader')) return;
      const tag = document.activeElement?.tagName || '';
      if (['INPUT', 'TEXTAREA', 'SELECT', 'OPTION'].includes(tag)) return;
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowLeft') {
        const p = getAdjacentPosition(-1);
        if (p) selectPosition(p.chIdx, p.stIdx);
      } else if (e.key === 'ArrowRight') {
        const n = getAdjacentPosition(1);
        if (n) selectPosition(n.chIdx, n.stIdx);
      }
    });

    if ('speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', renderVoiceBar);
    }

    document.querySelectorAll('.scope-btn[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.summaryScope = btn.dataset.scope;
        document.querySelectorAll('.scope-btn[data-scope]').forEach((b) => {
          b.classList.toggle('active', b.dataset.scope === state.summaryScope);
        });
        renderSummary();
      });
    });

    document.querySelectorAll('.font-pill-btn[data-quote-font]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.quoteFont === state.quoteFontMode);
      btn.addEventListener('click', () => {
        state.quoteFontMode = btn.dataset.quoteFont;
        try {
          localStorage.setItem(STORAGE.quoteFont, state.quoteFontMode);
        } catch {}
        document.querySelectorAll('.font-pill-btn[data-quote-font]').forEach((b) => {
          b.classList.toggle('active', b.dataset.quoteFont === state.quoteFontMode);
        });
        renderQuotes();
      });
    });

    document.getElementById('quotes-filter-cat').addEventListener('change', renderQuotes);
    document.getElementById('quotes-search').addEventListener('input', renderQuotes);
    document.getElementById('glossary-filter-cat').addEventListener('change', renderGlossary);
    document.getElementById('glossary-search').addEventListener('input', renderGlossary);

    buildChapterNavList(document.getElementById('desktop-chapter-list'), false);
    buildChapterNavList(document.getElementById('mobile-chapter-list'), true);
    initQuoteCategories();
    initGlossaryCategories();

    renderReader();
    renderSummary();
    renderQuotes();
    renderGlossary();
    renderQuizTab();

    document.getElementById('btnQuizSchemaToggle')?.addEventListener('click', () => {
      const st = computeGroupStats(quizState.groupId);
      if (!st.allDone) { openQuizLockModal(quizState.groupId); return; }
      quizState.schemaOpen = !quizState.schemaOpen;
      saveQuizState();
      renderAllQuizViews();
    });
    document.getElementById('closeQuizLockModal')?.addEventListener('click', () => {
      document.getElementById('quizLockModal')?.close();
    });

    const TRANSLIT_CONSONANTS = [
      ['ا / أ / إ', '— (awal) / ’', 'Aḥmad, Islām, al-Qur’ān, iḥyā’'],
      ['ب', 'b', 'bāb, binā’, al-baqā’'],
      ['ت', 't', 'tamaddun, tarbiyah, tajdīd'],
      ['ث', 'th', 'thawābit, al-tsawrah, ḥadīth'],
      ['ج', 'j', 'jisr al-‘ubūr, jamā‘ah, jihād'],
      ['ح', 'ḥ', 'ḥayāh, al-ḥikmah, Muḥammad'],
      ['خ', 'kh', 'khātimah, khilāfah, akhlāq'],
      ['د', 'd', 'da‘wah, al-dīn, tamaddun'],
      ['ذ', 'dh', 'dhikr, badhl, al-nadhīr'],
      ['ر', 'r', 'al-Rashid, rūḥiyyah, risālah'],
      ['ز', 'z', 'zaman, zakāh, al-tawāzun'],
      ['س', 's', 'siyāsah, salām, sakīnah'],
      ['ش', 'sy', 'syarī‘ah, syūrā, syu‘ūr'],
      ['ص', 'ṣ', 'ṣinā‘ah, maṣlaḥah, ṣabr'],
      ['ض', 'ḍ', 'ḥaḍārah, faḍīlah, farḍ'],
      ['ط', 'ṭ', 'takhṭīṭ, al-ṭā‘ah, al-ṭamūḥ'],
      ['ظ', 'ẓ', 'niẓām, ẓāhir, muḥāfaẓah'],
      ['ع', '‘', 'ṣinā‘at al-ḥayāh, ‘aql, da‘wah'],
      ['غ', 'gh', 'ghāyah, ghuluw, al-maghrib'],
      ['ف', 'f', 'fiqh, faḍīlah, fann'],
      ['ق', 'q', 'qiyādah, iqtisād, al-qiyam'],
      ['ك', 'k', 'kitāb, kamāl, ḥikmah'],
      ['ل', 'l', 'li-llāh, al-‘ulūm, al-māl'],
      ['م', 'm', 'māl, mu‘allim, tamaddun'],
      ['ن', 'n', 'al-nūr, niẓām, nafs'],
      ['هـ', 'h', 'himmah, hidāyah, burhān'],
      ['و', 'w', 'waḥy, watan, wafā’'],
      ['ي', 'y', 'rūḥiyyah, ḥarakiyyah, al-yaqīn'],
      ['ة', 'h / t', 'ḥayāh (waqaf) · ṣinā‘at al-ḥayāh (iḍāfah)'],
      ['ء', '’', 'iḥyā’, ‘ulamā’, binā’'],
    ];

    function renderTranslitModal() {
      const body = document.getElementById('translitModalBody');
      if (!body) return;
      const half = Math.ceil(TRANSLIT_CONSONANTS.length / 2);
      const renderRows = (rows) => rows.map(([ar, rumi, ex]) => `
        <tr>
          <td class="translit-ar-glyph" dir="rtl" lang="ar">${escHtml(ar)}</td>
          <td><span class="translit-rumi-code">${escHtml(rumi)}</span></td>
          <td><em>${escHtml(ex)}</em></td>
        </tr>
      `).join('');
      body.innerHTML = `
        <div class="translit-intro">
          <h2>Piawaian Transliterasi Arab–Rumi <em>Ṣinā‘at al-Ḥayāh</em></h2>
          <p>Aplikasi ini menggunakan sistem transliterasi ilmiah <strong>Akademik Nusantara / JAKIM–DBP</strong> (berasaskan jadual Library of Congress dengan penyesuaian konsonan Melayu seperti <strong>sy</strong> bagi <em>ش</em>), supaya bacaan istilah tamadun, pembaharuan teori haraki dan nama tokoh kekal tepat serta seragam.</p>
        </div>
        <div>
          <h3 class="translit-section-title">1. Jadual Padanan Konsonan Arab – Rumi (30 Huruf &amp; Tanda)</h3>
          <div class="translit-two-col">
            <div class="translit-table-wrap"><table class="translit-table"><thead><tr><th>Huruf</th><th>Rumi</th><th>Contoh dalam Aplikasi</th></tr></thead><tbody>${renderRows(TRANSLIT_CONSONANTS.slice(0, half))}</tbody></table></div>
            <div class="translit-table-wrap"><table class="translit-table"><thead><tr><th>Huruf</th><th>Rumi</th><th>Contoh dalam Aplikasi</th></tr></thead><tbody>${renderRows(TRANSLIT_CONSONANTS.slice(half))}</tbody></table></div>
          </div>
        </div>
        <div>
          <h3 class="translit-section-title">2. Vokal Pendek, Vokal Panjang (Mad), Diftong &amp; Syaddah</h3>
          <div class="translit-table-wrap">
            <table class="translit-table">
              <thead><tr><th>Kategori</th><th>Tanda / Gabungan</th><th>Padanan Rumi</th><th>Contoh Penggunaan</th></tr></thead>
              <tbody>
                <tr><td>Vokal Pendek</td><td><span class="translit-ar-glyph" dir="rtl" lang="ar">فَتْحَة · كَسْرَة · ضَمَّة</span></td><td><span class="translit-rumi-code">a · i · u</span></td><td><em>fiqh, ‘ilm, khuluq</em></td></tr>
                <tr><td>Vokal Panjang (Mad)</td><td><span class="translit-ar-glyph" dir="rtl" lang="ar">ا / ى · ي · و</span></td><td><span class="translit-rumi-code">ā · ī · ū</span></td><td><em>ṣinā‘ah, ḥayāh, syūrā</em></td></tr>
                <tr><td>Diftong</td><td><span class="translit-ar-glyph" dir="rtl" lang="ar">ـَوْ · ـَيْ</span></td><td><span class="translit-rumi-code">aw · ay</span></td><td><em>dawlah, awlawiyyāt, al-‘ayn</em></td></tr>
                <tr><td>Syaddah / Tasydīd</td><td>Huruf berganda</td><td><span class="translit-rumi-code">bb, dd, -iyy / -iyyah</span></td><td><em>Muḥammad, tamaddun, rūḥiyyah</em></td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3 class="translit-section-title">3. Kaedah Penulisan &amp; Penyelarasan Bahasa Melayu</h3>
          <ul class="translit-rules-list">
            <li><strong>Kata Sandang (<em>Alif-Lām</em> / الـ):</strong> Ditulis secara seragam dengan <strong>al-</strong> tanpa asimilasi syamsiah demi memelihara akar kata Arab (cth: <em>al-Rashid</em>, <em>al-Ḥayāh</em>, <em>al-Nūr</em>).</li>
            <li><strong>Pembezaan <em>‘Ayn</em> (‘) dan <em>Hamzah</em> (’):</strong> Konsonan <strong>ع</strong> diwakili koma terbalik membuka (<strong>‘</strong>, cth: <em>ṣinā‘ah</em>, <em>da‘wah</em>), manakala hamzah tengah/akhir <strong>ء</strong> diwakili apostrof menutup (<strong>’</strong>, cth: <em>binā’</em>, <em>‘ulamā’</em>).</li>
            <li><strong>Kata Pinjaman DBP vs Istilah Teknikal:</strong> Kata pinjaman Arab baku dalam ejaan DBP dikekalkan selesa dibaca dalam prosa Melayu (<em>al-Quran, hadis, solat, jihad, dakwah, takwa, tarbiah</em>), manakala judul karya, nama tokoh dan istilah khusus Arab menggunakan transliterasi penuh.</li>
          </ul>
        </div>
      `;
    }

    function openTranslitModal() {
      renderTranslitModal();
      document.getElementById('translitModal')?.showModal();
    }
    document.getElementById('openTranslitBtn')?.addEventListener('click', openTranslitModal);
    document.getElementById('closeTranslitModal')?.addEventListener('click', () => document.getElementById('translitModal')?.close());
    document.getElementById('footerCloseTranslitModal')?.addEventListener('click', () => document.getElementById('translitModal')?.close());

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }


  // === STANDARD MOD FOKUS BACAAN (F / Esc) ===
  (function initStandardFocusMode() {
    const KEY = 'sinaat_focus_mode';
    const btn = document.getElementById('focusModeBtn');
    function applyFocus(on) {
      document.body.classList.toggle('focus-mode', !!on);
      if (btn) {
        btn.classList.toggle('active', !!on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? '🎯 Keluar Fokus' : '🎯 Fokus';
      }
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (_) {}
    }
    if (btn) {
      btn.addEventListener('click', () => {
        applyFocus(!document.body.classList.contains('focus-mode'));
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('focus-mode')) {
        applyFocus(false);
        return;
      }
      if (e.key && e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (e.target && e.target.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea' && tag !== 'select' && !e.target?.isContentEditable) {
          e.preventDefault();
          applyFocus(!document.body.classList.contains('focus-mode'));
        }
      }
    });
    try {
      if (localStorage.getItem(KEY) === '1') applyFocus(true);
    } catch (_) {}
  })();

  document.addEventListener('DOMContentLoaded', init);
})();
