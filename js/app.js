(() => {
  'use strict';

  const DATA = window.SINAAT_DATA || { metadata: {}, chapters: [], footnotes: [] };
  const QUOTES = Array.isArray(window.SINAAT_QUOTES) ? window.SINAAT_QUOTES : [];
  const GLOSSARY = Array.isArray(window.SINAAT_GLOSSARY) ? window.SINAAT_GLOSSARY : [];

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

  function stopArabicSpeech() {
    state.ttsSessionId++;
    state.speakingScope = null;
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
      if (p.length <= 210) {
        out.push(p);
      } else {
        let buf = '';
        for (const w of p.split(' ')) {
          if ((buf + ' ' + w).length > 200) {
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
    if (!('speechSynthesis' in window)) {
      showToast('Pelayar ini tidak menyokong bacaan suara Arab.');
      return;
    }
    const voice = pickArabicVoice();
    if (!voice) {
      showToast('Suara Arab (ar-SA) belum ditemui. Buka di Microsoft Edge atau aktifkan pek bahasa Arab.');
      return;
    }
    stopArabicSpeech();
    const isOnlineNeural = /online|natural/i.test(voice.name || '');
    const chunks = texts.flatMap((t) => splitSpeechChunks(t, isOnlineNeural));
    if (!chunks.length) {
      showToast('Tiada teks Arab untuk dibacakan di subtajuk ini.');
      return;
    }
    const myId = ++state.ttsSessionId;
    state.speakingScope = scope;
    syncSpeakButtons();

    let idx = 0;
    const next = () => {
      if (myId !== state.ttsSessionId || idx >= chunks.length) {
        if (myId === state.ttsSessionId) {
          state.speakingScope = null;
          syncSpeakButtons();
        }
        return;
      }
      const chunkText = chunks[idx++];
      const u = new SpeechSynthesisUtterance(chunkText);
      u.voice = voice;
      u.lang = voice.lang || 'ar-SA';
      u.rate = isBasmalahText(chunkText) ? Math.min(state.ttsRate, 0.88) : state.ttsRate;
      u.onend = next;
      u.onerror = (e) => {
        if (myId !== state.ttsSessionId) return;
        if (e && (e.error === 'canceled' || e.error === 'interrupted')) return;
        stopArabicSpeech();
      };
      window.speechSynthesis.speak(u);
    };
    next();
  }

  function renderVoiceBar() {
    const bar = document.getElementById('ar-voice-bar');
    if (!bar) return;
    if (!('speechSynthesis' in window) || state.displayMode === 'malay') {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const voices = getArabicVoices();
    const chosen = pickArabicVoice();
    if (!voices.length) {
      bar.innerHTML = '<span>ℹ️ Tip Bacaan Arab: Buka di <strong>Microsoft Edge</strong> atau pasang pek bahasa <em>Arabic (Saudi Arabia)</em> untuk suara <strong>Microsoft Hamed / Zariyah</strong>.</span>';
      return;
    }
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Pilih suara Arab');
    voices.forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name.replace(/Microsoft |Online \(Natural\) - /g, '')} (${v.lang})`;
      if (chosen && v.name === chosen.name) opt.selected = true;
      sel.appendChild(opt);
    });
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
        capBadge.textContent = 'KULIT RASMI KITAB';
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

    ['copy', 'cut', 'contextmenu', 'dragstart'].forEach((evt) => {
      document.addEventListener(evt, (e) => {
        if (allowProgrammaticCopy || isEditableTarget(e.target)) return;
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

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
