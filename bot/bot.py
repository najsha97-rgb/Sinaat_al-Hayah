#!/usr/bin/env python3
"""
SINAAT_BOT — Bot Telegram Interaktif Buku Ṣinā‘at al-Ḥayāh (Membina Kehidupan)
Karya Muḥammad Aḥmad al-Rāsyid.
Menyediakan bacaan dwibahasa Arab–Melayu, nota kaki [1..89], ringkasan eksklusif,
60 mutiara kata hikmah, 45 glosari istilah, dan carian penuh.
"""

import concurrent.futures
import html
import json
import os
import random
import re
import socket
import socketserver
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler
from pathlib import Path

# Line buffering untuk log pantas di Windows
try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

# Paksa resolusi IPv4 untuk mengelakkan kelewatan 20 saat (timeout IPv6) di Windows / ISP tempatan
_original_getaddrinfo = socket.getaddrinfo

def _ipv4_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    return _original_getaddrinfo(host, port, socket.AF_INET, type, proto, flags)

socket.getaddrinfo = _ipv4_getaddrinfo

try:
    import requests
except ImportError:  # Membolehkan semakan luar talian tanpa requests terpasang
    requests = None

# Kunci Single-Instance: Pastikan hanya satu proses bot sahaja yang berjalan pada satu masa
_SINGLE_INSTANCE_SOCKET = None

def acquire_single_instance_lock(port: int = 49152):
    global _SINGLE_INSTANCE_SOCKET
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.bind(("127.0.0.1", port))
        _SINGLE_INSTANCE_SOCKET = s
        return True
    except OSError:
        return False

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "sinaat_data.json"
QUOTES_FILE = BASE_DIR / "sinaat_quotes.json"
GLOSSARY_FILE = BASE_DIR / "sinaat_glossary.json"
CONFIG_FILE = BASE_DIR / "config.json"
MEDIA_TRACKER_FILE = BASE_DIR / "media_tracker.json"
ACTIVITY_LOG_FILE = BASE_DIR / "bot_activity.log"


def log_activity(msg: str):
    ts = time.strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line, flush=True)
    try:
        with ACTIVITY_LOG_FILE.open("a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


def load_media_tracker() -> dict:
    if MEDIA_TRACKER_FILE.exists():
        try:
            raw = json.loads(MEDIA_TRACKER_FILE.read_text(encoding="utf-8"))
            return {int(k): list(v) for k, v in raw.items()}
        except Exception:
            pass
    return {}


def save_media_tracker(data: dict):
    try:
        serializable = {str(k): list(v) for k, v in data.items()}
        MEDIA_TRACKER_FILE.write_text(json.dumps(serializable), encoding="utf-8")
    except Exception:
        pass

SUMMARY_PDF_CANDIDATES = [
    BASE_DIR / "Ringkasan_Eksklusif_Sinaat_al_Hayah.pdf",
    BASE_DIR.parent / "docs" / "Ringkasan_Eksklusif_Sinaat_al_Hayah.pdf",
    BASE_DIR.parent / "pdf" / "Ringkasan_Eksklusif_Sinaat_al_Hayah.pdf",
    BASE_DIR.parent / "PENERBITAN BUKU" / "Ringkasan_Eksklusif_Sinaat_al_Hayah.pdf",
]

COVER_CANDIDATES = [
    BASE_DIR / "cover_sinaat.png",
    BASE_DIR.parent / "images" / "cover_sinaat.png",
    BASE_DIR.parent / "SINAAT_PWA" / "images" / "cover_sinaat.png",
    BASE_DIR.parent / "PENERBITAN BUKU" / "ilustrasi" / "cover_redrawn_sinaat.png",
]


def load_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


BOOK_DATA = load_json(DATA_FILE, {"metadata": {}, "chapters": [], "footnotes": []})
QUOTES_DATA = load_json(QUOTES_FILE, [])
GLOSSARY_DATA = load_json(GLOSSARY_FILE, [])
FOOTNOTE_MAP = {str(f["id"]): f for f in BOOK_DATA.get("footnotes", [])}

USER_STATE = {}
STATE_LOCK = threading.Lock()


def get_user_prefs(chat_id: int) -> dict:
    with STATE_LOCK:
        prefs = USER_STATE.setdefault(
            chat_id,
            {"mode": "bilingual", "ch_idx": 1, "st_idx": 0},
        )
        return dict(prefs)


def set_user_prefs(chat_id: int, **kwargs) -> dict:
    with STATE_LOCK:
        prefs = USER_STATE.setdefault(
            chat_id,
            {"mode": "bilingual", "ch_idx": 1, "st_idx": 0},
        )
        prefs.update(kwargs)
        return dict(prefs)


ARABIC_DIGITS = {'0':'٠', '1':'١', '2':'٢', '3':'٣', '4':'٤', '5':'٥', '6':'٦', '7':'٧', '8':'٨', '9':'٩'}
ASCII_DIGITS = {v: k for k, v in ARABIC_DIGITS.items()}

def to_arabic_num(n: int) -> str:
    return "".join(ARABIC_DIGITS[d] for d in str(n))

def to_k2_ayah(n: int) -> str:
    # \uFD3F = ﴿ (pembuka di sebelah kanan dalam konteks RTL)
    # \uFD3E = ﴾ (penutup di sebelah kiri dalam konteks RTL)
    return f"\uFD3F{to_arabic_num(n)}\uFD3E"

def convert_ayah_symbols(text: str) -> str:
    if not text:
        return ""
    def repl_ar(m):
        digits_str = m.group(1)
        ascii_str = "".join(ASCII_DIGITS.get(d, d) for d in digits_str)
        try:
            val = int(ascii_str)
            return to_k2_ayah(val)
        except Exception:
            return m.group(0)

    res = re.sub(r'\u06dd\s*\u200d?([٠-٩]+)\u200d?', repl_ar, text)
    def repl_ascii(m):
        try:
            val = int(m.group(1))
            return to_k2_ayah(val)
        except Exception:
            return m.group(0)
    res = re.sub(r'\u06dd\s*([0-9]+)', repl_ascii, res)
    return res

def tg_escape(text) -> str:
    if text is None:
        return ""
    s = str(text)
    s = convert_ayah_symbols(s)
    s = s.replace(r"\'", "'").replace(r'\"', '"')
    s = s.replace("&#x27;", "'").replace("&apos;", "'")
    return html.escape(s, quote=False)


def md_to_tg_html(text: str) -> str:
    """Menukar penanda Markdown ringan dan blok nas kepada HTML Telegram yang seimbang dengan inden blockquote rasmi."""
    lines = (text or "").splitlines()
    out = []
    in_quote = False
    quote_buf = []

    def flush_quote():
        nonlocal in_quote, quote_buf
        if quote_buf:
            q_text = "\n".join(quote_buf).strip()
            ar_count = len(re.findall(r"[\u0600-\u06FF]", q_text))
            lat_count = len(re.findall(r"[a-zA-Z]", q_text))
            if ar_count >= 3 and ar_count > lat_count:
                clean_q = re.sub(r"^(?:🇸🇦|🇲🇾|\s)+", "", q_text).strip()
                out.append(f"<blockquote>\u200f\u202b{clean_q}\u202c</blockquote>")
            else:
                out.append(f"<blockquote>{q_text}</blockquote>")
            quote_buf = []
        in_quote = False

    for raw in lines:
        stripped = raw.strip()
        if not stripped:
            flush_quote()
            out.append("")
            continue

        is_bq = stripped.startswith(">")
        line_content = re.sub(r"^\s*>\s*", "", stripped).strip() if is_bq else stripped

        if line_content in ("[[NAS_BOX]]", "*>*", "---", "***"):
            continue

        ar_chars = len(re.findall(r"[\u0600-\u06FF]", line_content))
        lat_chars = len(re.findall(r"[a-zA-Z]", line_content))
        is_ar_quote = ar_chars >= 6 and ar_chars > lat_chars

        m_h = re.match(r"^#{1,4}\s+(.+)$", line_content)
        if m_h:
            flush_quote()
            out.append(f"<b>{tg_escape(m_h.group(1))}</b>")
            continue

        m_b = re.match(r"^(?:\*|-)\s+(.+)$", line_content)
        if m_b:
            line_content = f"• {m_b.group(1)}"

        esc = tg_escape(line_content)
        esc = re.sub(r"\*\*([^\*\n]+?)\*\*", r"<b>\1</b>", esc)
        esc = re.sub(r"\*([^\*\n]+?)\*", r"<i>\1</i>", esc)
        esc = esc.replace("`", "")

        if is_bq or is_ar_quote:
            if not in_quote:
                in_quote = True
            quote_buf.append(esc)
        else:
            flush_quote()
            out.append(esc)

    flush_quote()
    return "\n".join(out)

def chunk_html_message(text: str, limit: int = 3800) -> list[str]:
    """Memecah mesej panjang secara selamat mengikut perenggan di bawah had 4096 aksara Telegram."""
    if len(text) <= limit:
        return [text]
    chunks = []
    remaining = text
    while len(remaining) > limit:
        split_at = remaining.rfind("\n\n", 0, limit)
        if split_at < limit // 3:
            split_at = remaining.rfind("\n", 0, limit)
        if split_at < limit // 3:
            split_at = remaining.rfind(" ", 0, limit)
        if split_at <= 0:
            split_at = limit
        chunks.append(remaining[:split_at].rstrip())
        remaining = remaining[split_at:].lstrip()
    if remaining:
        chunks.append(remaining)
    return chunks


# ==========================================
# PENJANA PAPARAN MESEJ & PAPAN KEKUNCI
# ==========================================

def build_main_menu_response() -> tuple[str, dict]:
    meta = BOOK_DATA.get("metadata", {})
    cover_url = "https://sinaat-al-hayah.pages.dev/images/cover_sinaat.png"
    text = (
        f'<a href="{cover_url}">&#8205;</a>'
        f"<b>{tg_escape(meta.get('title' , 'Ṣinā‘at al-Ḥayāh — Membina Kehidupan'))}</b>\n"
        f"<i>{tg_escape(meta.get('subtitle', ''))}</i>\n"
        f"Karya: {tg_escape(meta.get('author', 'Muḥammad Aḥmad al-Rāsyid'))}\n"
        "────────────────────\n"
        f"📚 <b>{len(BOOK_DATA.get('chapters', []))} Bahagian</b> · "
        f"📑 <b>{meta.get('total_subtopics', 41)} Subtajuk</b>\n"
        f"📝 <b>{len(FOOTNOTE_MAP)} Nota Kaki</b> · "
        f"💎 <b>{len(QUOTES_DATA)} Mutiara Hikmah</b> · "
        f"📖 <b>{len(GLOSSARY_DATA)} Istilah Glosari</b>\n\n"
        "Pilih menu di bawah atau gunakan arahan:\n"
        "• <code>/bab</code> — Pilih bab &amp; baca dwibahasa\n"
        "• <code>/ringkasan</code> — Ringkasan eksklusif &amp; Kunci Amal Haraki\n"
        "• <code>/pdf</code> — Muat turun PDF Ringkasan Eksklusif\n"
        "• <code>/mutiara [kata]</code> — Mutiara kata hikmah\n"
        "• <code>/glosari [kata]</code> — Glosari istilah konsep\n"
        "• <code>/cari [kata kunci]</code> — Carian seluruh buku\n"
        "• <code>/nota [1-89]</code> — Semak nota kaki\n"
        "• <code>/kulit</code> — Ilustrasi &amp; huraian logik kulit buku\n"
        "• <code>/clear</code> — Bersihkan skrin daripada fail/mesej terbiar"
    )
    kb = {
        "inline_keyboard": [
            [
                {"text": "📖 Pilih Bab", "callback_data": "menu:bab"},
                {"text": "📋 Ringkasan", "callback_data": "menu:ringkasan"},
            ],
            [
                {"text": "📥 Muat Turun Ringkasan (PDF)", "callback_data": "action:pdf_ringkasan"},
                {"text": "💎 Mutiara Rawak", "callback_data": "quote:rand"},
            ],
            [
                {"text": "📚 Glosari Rawak", "callback_data": "gloss:rand"},
                {"text": "🖼️ Ilustrasi Kulit", "callback_data": "action:cover"},
            ],
            [
                {"text": "🧹 Bersihkan Skrin", "callback_data": "action:clear_chat"},
                {"text": "ℹ️ Panduan & Bantuan", "callback_data": "menu:help"},
            ],
            [
                {"text": "🔍 Enjin Carian", "callback_data": "menu:search"},
                {"text": "🌐 Buka Web PWA", "url": "https://sinaat-al-hayah.pages.dev/"},
            ],
        ]
    }
    return text, kb


def build_search_menu() -> tuple[str, dict]:
    text = (
        "🔍 <b>Enjin Carian Pantas Ṣinā‘at al-Ḥayāh</b>\n"
        "<i>Cari sebarang istilah, konsep haraki, nama tokoh, atau petikan di seluruh kitab.</i>\n"
        "────────────────────\n"
        "💡 <b>Pilihan Kaedah Carian:</b>\n"
        "1. <b>Carian Segera 1-Klik:</b> Tekan mana-mana kata kunci carian popular di bawah.\n"
        "2. <b>Carian Bebas:</b> Taip arahan <code>/cari [kata]</code> atau taip terus perkataan yang ingin dicari di ruangan sembang ini (contoh: <code>kesetiaan</code> atau <code>wala</code>).\n\n"
        "📌 <b>Topik & Kata Kunci Pilihan:</b>"
    )
    kb = {
        "inline_keyboard": [
            [
                {"text": "🔍 al-Walā'", "callback_data": "search:kw:wala"},
                {"text": "🔍 Haraki", "callback_data": "search:kw:haraki"},
            ],
            [
                {"text": "🔍 Motivasi", "callback_data": "search:kw:motivasi"},
                {"text": "🔍 Tarbiyah", "callback_data": "search:kw:tarbiyah"},
            ],
            [
                {"text": "🔍 Peradaban", "callback_data": "search:kw:peradaban"},
                {"text": "🔍 Kreativiti", "callback_data": "search:kw:kreativiti"},
            ],
            [
                {"text": "🔍 Sunnatullah", "callback_data": "search:kw:sunnah"},
                {"text": "🔍 al-Rāsyid", "callback_data": "search:kw:rasyid"},
            ],
            [
                {"text": "🏠 Menu Utama", "callback_data": "menu:home"},
            ],
        ]
    }
    return text, kb


def build_chapters_menu(prefix: str = "ch") -> tuple[str, dict]:
    title = "📖 <b>Pilih Bahagian / Bab Buku:</b>" if prefix == "ch" else "📋 <b>Pilih Bab untuk Ringkasan Eksklusif:</b>"
    rows = []
    if prefix == "sum":
        rows.append([{"text": "📥 Muat Turun Ringkasan Penuh (PDF)", "callback_data": "action:pdf_ringkasan"}])
    for idx, ch in enumerate(BOOK_DATA.get("chapters", [])):
        label = f"{ch['number']} — {ch['title']}"
        if len(label) > 48:
            label = label[:45] + "..."
        rows.append([{"text": label, "callback_data": f"{prefix}:{idx}"}])
    rows.append([{"text": "🏠 Menu Utama", "callback_data": "menu:home"}])
    return title, {"inline_keyboard": rows}


def build_chapter_subtopics_menu(ch_idx: int) -> tuple[str, dict]:
    chapters = BOOK_DATA.get("chapters", [])
    if not chapters:
        return "Tiada data bab ditemui.", {}
    ch_idx = max(0, min(ch_idx, len(chapters) - 1))
    ch = chapters[ch_idx]
    text = (
        f"<b>{tg_escape(ch['number'])}: {tg_escape(ch['title'])}</b>\n"
        f"<i>{tg_escape(ch.get('title_ar', ''))}</i>\n"
        "────────────────────\n"
        "Pilih subtajuk untuk dibaca:"
    )
    rows = []
    for s_idx, st in enumerate(ch.get("subtopics", [])):
        s_title = st["title"]
        if len(s_title) > 50:
            s_title = s_title[:47] + "..."
        rows.append([{"text": f"{s_idx + 1}. {s_title}", "callback_data": f"read:{ch_idx}:{s_idx}"}])
    rows.append([
        {"text": "📋 Ringkasan Bab", "callback_data": f"sum:{ch_idx}"},
        {"text": "⬅️ Senarai Bab", "callback_data": "menu:bab"},
    ])
    return text, {"inline_keyboard": rows}


def format_subtopic_reading(chat_id: int, ch_idx: int, st_idx: int, page: int = 0) -> tuple[str, dict]:
    chapters = BOOK_DATA.get("chapters", [])
    ch_idx = max(0, min(ch_idx, len(chapters) - 1))
    ch = chapters[ch_idx]
    subtopics = ch.get("subtopics", [])
    st_idx = max(0, min(st_idx, len(subtopics) - 1))
    st = subtopics[st_idx]

    prefs = set_user_prefs(chat_id, ch_idx=ch_idx, st_idx=st_idx)
    mode = prefs["mode"]

    ar_paras = st.get("arabic_paragraphs", [])
    ms_paras = st.get("paragraphs", [])
    max_items = max(len(ms_paras), len(ar_paras), 1)
    # Dalam mod dwibahasa, 1 perenggan sepasang memastikan saiz mesej <2500 aksara,
    # sentiasa muat dalam SATU mesej Telegram dan diedit in-place tanpa membiak mesej terbiar.
    per_page = 1 if mode == "bilingual" else 2
    total_pages = max(1, (max_items + per_page - 1) // per_page)
    page = max(0, min(page, total_pages - 1))

    start = page * per_page
    end = min(max_items, start + per_page)

    mode_label = {"bilingual": "Dwibahasa", "malay": "Melayu", "arabic": "Arab"}[mode]
    ar_sub = f"\n\u200f<b>{tg_escape(st['title_ar'])}</b>" if st.get("title_ar") else ""
    lines = [
        f"<b>{tg_escape(ch['number'])}</b> · <i>{tg_escape(st['title'])}</i>{ar_sub}",
        f"<code>Mod: {mode_label} | Halaman {page + 1}/{total_pages}</code>",
        "────────────────────",
    ]
    if "BAB 6" in ch["number"].upper() and page == 0:
        lines.append("⚠️ <i>Nota: Halaman 132–133 naskhah asal tiada dalam imbasan asal.</i>")

    found_footnotes = []
    for i in range(start, end):
        block = []
        if mode in ("bilingual", "arabic") and i < len(ar_paras):
            ar_clean = tg_escape(ar_paras[i].strip())
            block.append(f"<blockquote>\u200f\u202b{ar_clean}\u202c</blockquote>")
        if mode in ("bilingual", "malay") and i < len(ms_paras):
            ms_txt = ms_paras[i]
            for fn_m in re.findall(r"\[\^?(\d+)\]", ms_txt):
                if fn_m not in found_footnotes:
                    found_footnotes.append(fn_m)
            block.append(f"🇲🇾 {md_to_tg_html(ms_txt)}")
        if block:
            lines.append("\n".join(block))

    if found_footnotes:
        fn_links = ", ".join(f"<code>/nota {n}</code>" for n in found_footnotes[:8])
        lines.append(f"📝 <b>Nota kaki berkaitan:</b> {fn_links}")

    nav_row = []
    if page > 0:
        nav_row.append({"text": "◀️ Seb.", "callback_data": f"read:{ch_idx}:{st_idx}:{page - 1}"})
    if page + 1 < total_pages:
        nav_row.append({"text": "Set. ▶️", "callback_data": f"read:{ch_idx}:{st_idx}:{page + 1}"})
    elif st_idx + 1 < len(subtopics):
        nav_row.append({"text": "Subtajuk Seterusnya ⏭️", "callback_data": f"read:{ch_idx}:{st_idx + 1}:0"})

    mode_row = [
        {"text": "✅ Dwibahasa" if mode == "bilingual" else "Dwibahasa", "callback_data": f"mode:bilingual:{ch_idx}:{st_idx}:{page}"},
        {"text": "✅ Melayu" if mode == "malay" else "Melayu", "callback_data": f"mode:malay:{ch_idx}:{st_idx}:{page}"},
        {"text": "✅ Arab" if mode == "arabic" else "Arab", "callback_data": f"mode:arabic:{ch_idx}:{st_idx}:{page}"},
    ]
    foot_row = [
        {"text": "📑 Subtajuk", "callback_data": f"ch:{ch_idx}"},
        {"text": "🏠 Menu", "callback_data": "menu:home"},
    ]
    kb = {"inline_keyboard": [r for r in (nav_row, mode_row, foot_row) if r]}
    return "\n\n".join(lines), kb


def format_summary(ch_idx: int) -> tuple[str, dict]:
    chapters = BOOK_DATA.get("chapters", [])
    ch_idx = max(0, min(ch_idx, len(chapters) - 1))
    ch = chapters[ch_idx]
    lines = [
        f"📋 <b>RINGKASAN EKSKLUSIF — {tg_escape(ch['number'])}</b>",
        f"<b>{tg_escape(ch['title'])}</b>",
        "────────────────────",
        md_to_tg_html(ch.get("summary") or "Ringkasan bab tersedia."),
    ]
    if ch.get("kunci_amal"):
        lines.append(f"\n🔥 <b>Kunci Amal Haraki:</b>\n{md_to_tg_html(ch['kunci_amal'])}")

    kb = {
        "inline_keyboard": [
            [
                {"text": "📖 Baca Teks Bab", "callback_data": f"ch:{ch_idx}"},
                {"text": "📋 Semua Ringkasan", "callback_data": "menu:ringkasan"},
            ],
            [
                {"text": "📥 Muat Turun Ringkasan (PDF)", "callback_data": "action:pdf_ringkasan"},
                {"text": "🏠 Menu Utama", "callback_data": "menu:home"},
            ],
        ]
    }
    return "\n\n".join(lines), kb


def format_quote(q_idx: int) -> tuple[str, dict]:
    if not QUOTES_DATA:
        return "Tiada mutiara kata hikmah ditemui.", {}
    q_idx = q_idx % len(QUOTES_DATA)
    q = QUOTES_DATA[q_idx]

    ar_quote = tg_escape(q.get("arabic", "").strip())
    tr_raw = q.get("translation", "").strip().strip('"“”\' ')
    tr_quote = tg_escape(tr_raw)
    speaker = tg_escape(q.get("speaker", "").strip())
    header = tg_escape(q.get("header", "").strip())

    text = (
        f"💎 <b>Mutiara Kata Hikmah #{q['number']} / {len(QUOTES_DATA)}</b>\n"
        f"<i>{header}</i>\n"
        "────────────────────\n"
        f"<blockquote>\u200f\u202b{ar_quote}\u202c</blockquote>\n\n"
        f"🇲🇾 <i>\"{tr_quote}\"</i>\n"
        f"— <b>{speaker}</b>"
    )
    if q.get("dimensi_haraki"):
        text += f"\n\n🔥 <b>Dimensi Haraki:</b>\n{tg_escape(q['dimensi_haraki'])}"

    kb = {
        "inline_keyboard": [
            [
                {"text": "◀️ Sebelum", "callback_data": f"q:{(q_idx - 1) % len(QUOTES_DATA)}"},
                {"text": "🎲 Rawak", "callback_data": "quote:rand"},
                {"text": "Seterus ▶️", "callback_data": f"q:{(q_idx + 1) % len(QUOTES_DATA)}"},
            ],
            [{"text": "🏠 Menu Utama", "callback_data": "menu:home"}],
        ]
    }
    return text, kb


def format_glossary_item(g_idx: int) -> tuple[str, dict]:
    if not GLOSSARY_DATA:
        return "Tiada istilah glosari ditemui.", {}
    g_idx = g_idx % len(GLOSSARY_DATA)
    g = GLOSSARY_DATA[g_idx]

    term_ar = tg_escape(g.get("term", "").strip())
    malay_tr = tg_escape(g.get("malay", "").strip())
    source = tg_escape(g.get("source", "").strip())
    definition = tg_escape(g.get("definition", "").strip())

    text = (
        f"📚 <b>Glosari #{g['number']} / {len(GLOSSARY_DATA)}</b> · <i>{tg_escape(g.get('category', ''))}</i>\n"
        f"<blockquote>\u200f\u202b{term_ar}\u202c</blockquote>\n\n"
        f"🇲🇾 <b>{malay_tr}</b>\n"
        f"<code>Sumber: {source}</code>\n"
        "────────────────────\n"
        f"<b>Maksud Konsep:</b> {definition}"
    )
    if g.get("application"):
        text += f"\n\n🎯 <b>Aplikasi Dakwah:</b>\n{tg_escape(g['application'])}"

    kb = {
        "inline_keyboard": [
            [
                {"text": "◀️ Sebelum", "callback_data": f"g:{(g_idx - 1) % len(GLOSSARY_DATA)}"},
                {"text": "🎲 Rawak", "callback_data": "gloss:rand"},
                {"text": "Seterus ▶️", "callback_data": f"g:{(g_idx + 1) % len(GLOSSARY_DATA)}"},
            ],
            [{"text": "🏠 Menu Utama", "callback_data": "menu:home"}],
        ]
    }
    return text, kb


def search_kitab(query: str) -> tuple[str, dict]:
    q = query.strip().lower()
    if len(q) < 2:
        return "Sila masukkan sekurang-kurangnya 2 aksara, contoh: <code>/cari kesetiaan</code>", {}

    hits = []
    buttons = []

    for c_idx, ch in enumerate(BOOK_DATA.get("chapters", [])):
        for s_idx, st in enumerate(ch.get("subtopics", [])):
            combined = " ".join(st.get("paragraphs", []) + st.get("arabic_paragraphs", []))
            pos = combined.lower().find(q)
            if pos != -1:
                snip = combined[max(0, pos - 35): pos + 95].replace("\n", " ")
                hits.append(f"📖 <b>{tg_escape(ch['number'])} — {tg_escape(st['title'])}</b>\n<i>...{tg_escape(snip)}...</i>")
                buttons.append([{"text": f"Baca: {ch['number']} ({s_idx + 1})", "callback_data": f"read:{c_idx}:{s_idx}:0"}])
                if len(hits) >= 4:
                    break
        if len(hits) >= 4:
            break

    for idx, item in enumerate(QUOTES_DATA):
        if q in f"{item.get('header','')} {item.get('translation','')} {item.get('arabic','')}".lower():
            hits.append(f"💎 <b>Mutiara #{item['number']}:</b> {tg_escape(item.get('header', ''))}")
            buttons.append([{"text": f"Buka Mutiara #{item['number']}", "callback_data": f"q:{idx}"}])
            if len(hits) >= 7:
                break

    for idx, g in enumerate(GLOSSARY_DATA):
        if q in f"{g.get('term','')} {g.get('malay','')} {g.get('definition','')}".lower():
            hits.append(f"📚 <b>Glosari #{g['number']}:</b> {tg_escape(g['term'])} — {tg_escape(g['malay'])}")
            buttons.append([{"text": f"Buka Glosari #{g['number']}", "callback_data": f"g:{idx}"}])
            if len(hits) >= 10:
                break

    if not hits:
        return f"Tiada padanan ditemui untuk <b>{tg_escape(query)}</b>.", {}

    buttons.append([
        {"text": "🔍 Carian Lain", "callback_data": "menu:search"},
        {"text": "🏠 Menu Utama", "callback_data": "menu:home"},
    ])
    header = f"🔍 <b>Hasil Carian:</b> <code>{tg_escape(query)}</code> ({len(hits)} teratas)\n────────────────────\n"
    return header + "\n\n".join(hits), {"inline_keyboard": buttons[:8]}


def handle_text_command(chat_id: int, text: str) -> dict:
    raw = (text or "").strip()
    parts = raw.split(maxsplit=1)
    cmd = parts[0].lower().split("@")[0] if parts else ""
    arg = parts[1].strip() if len(parts) > 1 else ""

    if cmd in ("/start", "/menu"):
        msg, kb = build_main_menu_response()
        return {"type": "message", "text": msg, "reply_markup": kb, "link_preview_options": {"url": "https://sinaat-al-hayah.pages.dev/images/cover_sinaat.png", "prefer_small_media": True, "show_above_text": True}}
    if cmd == "/bab":
        msg, kb = build_chapters_menu("ch")
        return {"type": "message", "text": msg, "reply_markup": kb}
    if cmd == "/ringkasan":
        msg, kb = build_chapters_menu("sum")
        return {"type": "message", "text": msg, "reply_markup": kb}
    if cmd == "/mutiara":
        if not arg:
            msg, kb = format_quote(random.randrange(len(QUOTES_DATA)))
            return {"type": "message", "text": msg, "reply_markup": kb}
        matches = [
            i for i, q in enumerate(QUOTES_DATA)
            if arg.lower() in f"{q.get('header','')} {q.get('translation','')} {q.get('arabic','')} {q.get('speaker','')}".lower()
        ]
        if not matches:
            return {"type": "message", "text": f"Tiada mutiara kata hikmah sepadan dengan <b>{tg_escape(arg)}</b>.", "reply_markup": None}
        msg, kb = format_quote(matches[0])
        return {"type": "message", "text": msg, "reply_markup": kb}
    if cmd == "/glosari":
        if not arg:
            msg, kb = format_glossary_item(random.randrange(len(GLOSSARY_DATA)))
            return {"type": "message", "text": msg, "reply_markup": kb}
        matches = [
            i for i, g in enumerate(GLOSSARY_DATA)
            if arg.lower() in f"{g.get('term','')} {g.get('malay','')} {g.get('definition','')}".lower()
        ]
        if not matches:
            return {"type": "message", "text": f"Tiada istilah glosari sepadan dengan <b>{tg_escape(arg)}</b>.", "reply_markup": None}
        msg, kb = format_glossary_item(matches[0])
        return {"type": "message", "text": msg, "reply_markup": kb}
    if cmd == "/cari":
        if not arg:
            msg, kb = build_search_menu()
            return {"type": "message", "text": msg, "reply_markup": kb}
        msg, kb = search_kitab(arg)
        return {"type": "message", "text": msg, "reply_markup": kb}
    if cmd == "/nota":
        key = re.sub(r"[^\d]", "", arg)
        entry = FOOTNOTE_MAP.get(key)
        if not entry:
            return {"type": "message", "text": f"Nota kaki bernombor <code>{tg_escape(arg or '?')}</code> tidak ditemui (julat sah: 1–{len(FOOTNOTE_MAP)}).", "reply_markup": None}
        return {
            "type": "message",
            "text": f"📝 <b>Nota Kaki [{key}]</b> (<i>{tg_escape(entry.get('chapter', ''))}</i>)\n────────────────────\n{tg_escape(entry['text'])}",
            "reply_markup": None,
        }
    if cmd in ("/pdf", "/ringkasan_pdf", "/muatturun"):
        return {"type": "pdf_ringkasan"}
    if cmd in ("/clear", "/bersih", "/padam", "/sapu"):
        return {"type": "clear_chat"}
    if cmd == "/kulit":
        return {"type": "cover"}
    if cmd in ("/help", "/bantuan"):
        msg, kb = build_main_menu_response()
        return {"type": "message", "text": msg, "reply_markup": kb, "link_preview_options": {"url": "https://sinaat-al-hayah.pages.dev/images/cover_sinaat.png", "prefer_small_media": True, "show_above_text": True}}

    # Jika teks biasa ditaip, anggap sebagai carian pantas
    msg, kb = search_kitab(raw)
    return {"type": "message", "text": msg, "reply_markup": kb}


def handle_callback(chat_id: int, data: str) -> dict:
    if data == "menu:home" or data == "menu:help":
        msg, kb = build_main_menu_response()
        return {"type": "edit", "text": msg, "reply_markup": kb, "link_preview_options": {"url": "https://sinaat-al-hayah.pages.dev/images/cover_sinaat.png", "prefer_small_media": True, "show_above_text": True}}
    if data == "menu:bab":
        msg, kb = build_chapters_menu("ch")
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data == "menu:ringkasan":
        msg, kb = build_chapters_menu("sum")
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data in ("action:pdf_ringkasan", "action:pdf"):
        return {"type": "pdf_ringkasan"}
    if data in ("action:clear_chat", "action:bersih", "action:clear"):
        return {"type": "clear_chat"}
    if data in ("del:media", "action:del_media"):
        return {"type": "delete_media"}
    if data == "action:cover":
        return {"type": "cover"}
    if data == "quote:rand":
        msg, kb = format_quote(random.randrange(len(QUOTES_DATA)))
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data == "gloss:rand":
        msg, kb = format_glossary_item(random.randrange(len(GLOSSARY_DATA)))
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data == "menu:search":
        msg, kb = build_search_menu()
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data.startswith("search:kw:"):
        kw = data.split("search:kw:", 1)[1]
        msg, kb = search_kitab(kw)
        return {"type": "edit", "text": msg, "reply_markup": kb}

    parts = data.split(":")
    kind = parts[0]
    if kind == "ch" and len(parts) >= 2:
        msg, kb = build_chapter_subtopics_menu(int(parts[1]))
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if kind == "sum" and len(parts) >= 2:
        msg, kb = format_summary(int(parts[1]))
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if kind == "read" and len(parts) >= 3:
        page = int(parts[3]) if len(parts) >= 4 else 0
        msg, kb = format_subtopic_reading(chat_id, int(parts[1]), int(parts[2]), page)
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if kind == "mode" and len(parts) >= 5:
        set_user_prefs(chat_id, mode=parts[1])
        msg, kb = format_subtopic_reading(chat_id, int(parts[2]), int(parts[3]), int(parts[4]))
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if kind == "q" and len(parts) >= 2:
        msg, kb = format_quote(int(parts[1]))
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if kind == "g" and len(parts) >= 2:
        msg, kb = format_glossary_item(int(parts[1]))
        return {"type": "edit", "text": msg, "reply_markup": kb}

    msg, kb = build_main_menu_response()
    return {"type": "edit", "text": msg, "reply_markup": kb}


# ==========================================
# PELAYAN HTTP 24/7 & KLIEN API TELEGRAM
# ==========================================

class HealthCheckHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        self.wfile.write(b"SINAAT_BOT aktif dan bersedia!")

    def log_message(self, format, *args):
        return


class RobustHTTPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_health_server():
    port = int(os.environ.get("PORT", "8080"))
    try:
        server = RobustHTTPServer(("0.0.0.0", port), HealthCheckHandler)
        t = threading.Thread(target=server.serve_forever, daemon=True)
        t.start()
        print(f"[HealthCheck] Aktif pada port {port}")
    except OSError as exc:
        print(f"[Amaran] Tidak dapat membuka port {port}: {exc}")


def load_bot_token() -> str:
    env_tok = os.environ.get("TELEGRAM_BOT_TOKEN_SINAAT") or os.environ.get("TELEGRAM_BOT_TOKEN")
    if env_tok:
        return env_tok.strip()
    if CONFIG_FILE.exists():
        cfg = load_json(CONFIG_FILE, {})
        tok = cfg.get("token", "").strip()
        if tok and "LETAKKAN" not in tok.upper():
            return tok
    return ""


class TelegramClient:
    def __init__(self, token: str):
        self.base = f"https://api.telegram.org/bot{token}"
        self.session = requests.Session()
        self.poll_session = requests.Session()
        adapter = requests.adapters.HTTPAdapter(pool_connections=10, pool_maxsize=20, max_retries=2)
        self.session.mount("https://", adapter)
        self.poll_session.mount("https://", adapter)
        self.upload_lock = threading.Lock()
        self.uploading_chats: set[int] = set()
        self.media_lock = threading.Lock()
        self.media_messages: dict[int, list[int]] = load_media_tracker()
        self.reading_messages: dict[int, list[int]] = {}

    def acquire_upload(self, chat_id: int) -> bool:
        with self.upload_lock:
            if chat_id in self.uploading_chats:
                return False
            self.uploading_chats.add(chat_id)
            return True

    def release_upload(self, chat_id: int):
        with self.upload_lock:
            self.uploading_chats.discard(chat_id)

    def is_uploading(self, chat_id: int) -> bool:
        with self.upload_lock:
            return chat_id in self.uploading_chats

    def register_media_message(self, chat_id: int, message_id: int):
        with self.media_lock:
            msgs = self.media_messages.setdefault(chat_id, [])
            if message_id not in msgs:
                msgs.append(message_id)
            save_media_tracker(self.media_messages)
        log_activity(f"REGISTER MEDIA: chat_id={chat_id}, message_id={message_id}")

    def unregister_media_message(self, chat_id: int, message_id: int):
        with self.media_lock:
            msgs = self.media_messages.get(chat_id, [])
            if message_id in msgs:
                msgs.remove(message_id)
            save_media_tracker(self.media_messages)
        log_activity(f"UNREGISTER MEDIA: chat_id={chat_id}, message_id={message_id}")

    def register_reading_message(self, chat_id: int, message_id: int):
        with self.media_lock:
            msgs = self.reading_messages.setdefault(chat_id, [])
            if message_id not in msgs:
                msgs.append(message_id)

    def cleanup_reading_messages(self, chat_id: int, current_id: int | None = None):
        with self.media_lock:
            msgs = self.reading_messages.pop(chat_id, [])
        for mid in msgs:
            if mid != current_id:
                try:
                    self.call("deleteMessage", {"chat_id": chat_id, "message_id": mid})
                except Exception:
                    pass
        # Padam juga mesej gantung terdahulu (current_id - 1, current_id - 2) jika ada sisa bacaan lama
        if current_id:
            for offset in (1, 2, 3):
                target = current_id - offset
                try:
                    self.call("deleteMessage", {"chat_id": chat_id, "message_id": target})
                except Exception:
                    pass

    def cleanup_media_messages(self, chat_id: int):
        with self.media_lock:
            msgs = self.media_messages.pop(chat_id, [])
            save_media_tracker(self.media_messages)
        for mid in msgs:
            try:
                r = self.call("deleteMessage", {"chat_id": chat_id, "message_id": mid})
                log_activity(f"CLEANUP MEDIA: chat_id={chat_id}, mid={mid}, ok={r.get('ok')}")
            except Exception as e:
                log_activity(f"CLEANUP ERROR: chat_id={chat_id}, mid={mid}, exc={e}")

    def sweep_orphan_messages(self, chat_id: int, current_menu_id: int, forward_range: int = 10, backward_range: int = 0):
        # 1. Bersihkan semua media yang direkod dalam tracker (termasuk dari disk)
        self.cleanup_media_messages(chat_id)

        # 2. Sapu bersih mesej-mesej bot selepas menu ini (offset +1 hingga +forward_range)
        # tempat di mana dokumen PDF dihantar dan melekat
        for offset in range(1, forward_range + 1):
            target_id = current_menu_id + offset
            try:
                r = self.call("deleteMessage", {"chat_id": chat_id, "message_id": target_id})
                if r.get("ok"):
                    log_activity(f"SWEEP SUCCESS (+{offset}): chat_id={chat_id}, deleted target_id={target_id}")
            except Exception:
                pass

        # 3. Jika ada backward range (contohnya ketika /clear)
        for offset in range(1, backward_range + 1):
            target_id = current_menu_id - offset
            try:
                r = self.call("deleteMessage", {"chat_id": chat_id, "message_id": target_id})
                if r.get("ok"):
                    log_activity(f"SWEEP SUCCESS (-{offset}): chat_id={chat_id}, deleted target_id={target_id}")
            except Exception:
                pass

    def call(self, method: str, payload: dict, is_poll: bool = False):
        s = self.poll_session if is_poll else self.session
        timeout = 40 if is_poll else 15
        try:
            resp = s.post(f"{self.base}/{method}", json=payload, timeout=timeout)
            return resp.json()
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def send_action_result(self, chat_id: int, res: dict, message_id: int | None = None):
        if res["type"] == "clear_chat":
            if message_id:
                self.sweep_orphan_messages(chat_id, message_id, forward_range=15, backward_range=10)
            msg, kb = build_main_menu_response()
            banner = "🧹 <b>Skrin sembang telah disapu bersih!</b>\n<i>Fail PDF terbiar & mesej lama telah dipadamkan.</i>\n\n"
            if message_id:
                self.call("editMessageText", {
                    "chat_id": chat_id,
                    "message_id": message_id,
                    "text": banner + msg,
                    "parse_mode": "HTML",
                    "reply_markup": kb,
                    "link_preview_options": {"url": "https://sinaat-al-hayah.pages.dev/images/cover_sinaat.png", "prefer_small_media": True, "show_above_text": True},
                })
            else:
                self.call("sendMessage", {
                    "chat_id": chat_id,
                    "text": banner + msg,
                    "parse_mode": "HTML",
                    "reply_markup": kb,
                    "link_preview_options": {"url": "https://sinaat-al-hayah.pages.dev/images/cover_sinaat.png", "prefer_small_media": True, "show_above_text": True},
                })
            return

        if res["type"] == "delete_media":
            if message_id:
                r = self.call("deleteMessage", {"chat_id": chat_id, "message_id": message_id})
                self.unregister_media_message(chat_id, message_id)
                log_activity(f"MANUAL DELETE MEDIA: chat_id={chat_id}, msg_id={message_id}, ok={r.get('ok')}")
            return

        if res["type"] == "cover":
            if message_id:
                self.sweep_orphan_messages(chat_id, message_id, forward_range=6)
            else:
                self.cleanup_media_messages(chat_id)

            cover_path = next((p for p in COVER_CANDIDATES if p.exists()), None)
            if cover_path:
                with cover_path.open("rb") as f:
                    try:
                        resp = self.session.post(
                            f"{self.base}/sendPhoto",
                            data={
                                "chat_id": chat_id,
                                "caption": "🖼️ Ilustrasi Kulit Rasmi — Membina Kehidupan (Ṣinā‘at al-Ḥayāh)",
                                "reply_markup": json.dumps({
                                    "inline_keyboard": [
                                        [{"text": "🗑️ Tutup Foto Kulit", "callback_data": "del:media"}]
                                    ]
                                }),
                            },
                            files={"photo": (cover_path.name, f, "image/png")},
                            timeout=60,
                        )
                        if resp.status_code == 200:
                            rj = resp.json()
                            if rj.get("ok"):
                                self.register_media_message(chat_id, rj["result"]["message_id"])
                    except Exception as e:
                        log_activity(f"[Ralat sendPhoto] {e}")
            msg, kb = format_subtopic_reading(chat_id, 0, 0, 0)
            for chunk in chunk_html_message(msg):
                self.call("sendMessage", {"chat_id": chat_id, "text": chunk, "parse_mode": "HTML", "reply_markup": kb})
            return

        if res["type"] == "pdf_ringkasan":
            if not self.acquire_upload(chat_id):
                return
            try:
                # Sapu bersih PDF terdahulu jika ada sebelum menghantar yang baharu
                if message_id:
                    self.sweep_orphan_messages(chat_id, message_id, forward_range=6)
                else:
                    self.cleanup_media_messages(chat_id)

                pdf_path = next((p for p in SUMMARY_PDF_CANDIDATES if p.exists()), None)
                if not pdf_path:
                    self.call("sendMessage", {
                        "chat_id": chat_id,
                        "text": "Fail PDF Ringkasan Eksklusif sedang disiapkan. Sila layari Web PWA untuk bacaan pantas.",
                    })
                    return
                with pdf_path.open("rb") as f:
                    resp = self.session.post(
                        f"{self.base}/sendDocument",
                        data={
                            "chat_id": chat_id,
                            "caption": "📑 <b>Ringkasan Eksklusif & Peta Konsep Ṣinā‘at al-Ḥayāh</b>\n"
                                       "<i>Membina Kehidupan: Teori Kesetiaan, Motivasi & Strategi</i>\n"
                                       "Karya: Muḥammad Aḥmad al-Rāsyid rahimahullah",
                            "parse_mode": "HTML",
                            "reply_markup": json.dumps({
                                "inline_keyboard": [
                                    [{"text": "🗑️ Tutup / Padam Mesej PDF", "callback_data": "del:media"}]
                                ]
                            }),
                        },
                        files={"document": (pdf_path.name, f, "application/pdf")},
                        timeout=90,
                    )
                    if resp.status_code == 200:
                        rj = resp.json()
                        if rj.get("ok"):
                            new_mid = rj["result"]["message_id"]
                            self.register_media_message(chat_id, new_mid)
                            log_activity(f"PDF SENT: chat_id={chat_id}, new_mid={new_mid}")
                        else:
                            log_activity(f"PDF FAILED TG: chat_id={chat_id}, resp={rj}")
                    else:
                        log_activity(f"PDF FAILED HTTP: {resp.status_code}")
            except Exception as e:
                log_activity(f"[Ralat sendDocument] {e}")
            finally:
                self.release_upload(chat_id)
            return

        chunks = chunk_html_message(res["text"])
        kb = res.get("reply_markup")

        if res["type"] == "edit" and message_id and len(chunks) == 1:
            self.cleanup_media_messages(chat_id)
            # Bersihkan sebarang mesej bacaan dwibahasa lama yang masih terapung di atas
            if any(k in str(res.get("text", "")) for k in ("Mutiara Kata Hikmah", "Glosari #", "Membina Kehidupan")):
                self.cleanup_reading_messages(chat_id, current_id=message_id)
            payload = {
                "chat_id": chat_id,
                "message_id": message_id,
                "text": chunks[0],
                "parse_mode": "HTML",
            }
            if kb:
                payload["reply_markup"] = kb
            if res.get("link_preview_options"):
                payload["link_preview_options"] = res["link_preview_options"]
            else:
                payload["link_preview_options"] = {"is_disabled": True}
            r = self.call("editMessageText", payload)
            if r.get("ok"):
                return
            desc = str(r.get("description", "")).lower()
            if "message is not modified" in desc:
                return

        # Jika mesej teks baharu, bersihkan juga media lama yang direkodkan
        self.cleanup_media_messages(chat_id)

        for idx, chunk in enumerate(chunks):
            payload = {
                "chat_id": chat_id,
                "text": chunk,
                "parse_mode": "HTML",
            }
            if idx == len(chunks) - 1 and kb:
                payload["reply_markup"] = kb
            if res.get("link_preview_options"):
                payload["link_preview_options"] = res["link_preview_options"]
            else:
                payload["link_preview_options"] = {"is_disabled": True}
            resp = self.call("sendMessage", payload)
            if resp.get("ok"):
                new_mid = resp["result"]["message_id"]
                # Jika mesej bacaan sub-tajuk, rekodkan untuk dibersihkan kemudian jika ditinggalkan
                if "read:" in str(kb):
                    self.register_reading_message(chat_id, new_mid)


def main():
    if not acquire_single_instance_lock():
        print("[Amaran Kritis] Instance SINAAT_BOT lain sedang aktif! Proses ini ditamatkan serta-merta.")
        sys.exit(0)
    if requests is None:
        raise RuntimeError("Pakej 'requests' diperlukan. Sila pasang melalui: pip install -r requirements.txt")

    token = load_bot_token()
    if not token:
        raise RuntimeError(
            "Token Telegram belum ditetapkan! Tetapkan pembolehubah persekitaran "
            "TELEGRAM_BOT_TOKEN_SINAAT atau salin config.json.example ke config.json."
        )

    start_health_server()
    client = TelegramClient(token)
    offset = None
    executor = concurrent.futures.ThreadPoolExecutor(max_workers=4)
    log_activity("SINAAT_BOT sedang berjalan (Pantas IPv4 + Persistent Tracker + Auto-Sweep)...")

    def process_update(upd):
        try:
            if "message" in upd:
                msg = upd["message"]
                chat_id = msg["chat"]["id"]
                txt = msg.get("text", "")
                log_activity(f"MESSAGE from chat_id={chat_id}: text={txt}")
                if txt:
                    res = handle_text_command(chat_id, txt)
                    client.send_action_result(chat_id, res)
            elif "callback_query" in upd:
                cq = upd["callback_query"]
                cq_id = cq["id"]
                data = cq.get("data", "")
                msg = cq.get("message")
                if not msg:
                    client.call("answerCallbackQuery", {"callback_query_id": cq_id})
                    return
                chat_id = msg["chat"]["id"]
                msg_id = msg["message_id"]
                log_activity(f"CALLBACK from chat_id={chat_id}: msg_id={msg_id}, data={data}")

                # Cegah muat naik PDF bertindan jika ditekan berulang kali semasa proses muat naik berjalan
                if data in ("action:pdf_ringkasan", "action:pdf") and client.is_uploading(chat_id):
                    client.call("answerCallbackQuery", {
                        "callback_query_id": cq_id,
                        "text": "⏳ PDF sedang dimuat naik... Sila tunggu sebentar.",
                        "show_alert": False,
                    })
                    return

                # Jawab callback serta-merta agar UI butang responsif <0.2s tanpa putaran
                if data in ("action:clear_chat", "action:bersih", "action:clear"):
                    client.call("answerCallbackQuery", {
                        "callback_query_id": cq_id,
                        "text": "🧹 Membersihkan skrin...",
                        "show_alert": False,
                    })
                else:
                    client.call("answerCallbackQuery", {"callback_query_id": cq_id})

                res = handle_callback(chat_id, data)
                client.send_action_result(chat_id, res, message_id=msg_id)
        except Exception as exc:
            log_activity(f"[Ralat Proses Update] {exc}")

    while True:
        try:
            updates = client.call("getUpdates", {"timeout": 30, "offset": offset}, is_poll=True)
            if not updates.get("ok"):
                time.sleep(2)
                continue
            for upd in updates.get("result", []):
                offset = upd["update_id"] + 1
                executor.submit(process_update, upd)
        except KeyboardInterrupt:
            log_activity("SINAAT_BOT dihentikan.")
            executor.shutdown(wait=False)
            break
        except Exception as exc:
            log_activity(f"[Ralat Polling] {exc}")
            time.sleep(3)


if __name__ == "__main__":
    main()
