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
import threading
import time
from http.server import BaseHTTPRequestHandler
from pathlib import Path

# Paksa resolusi IPv4 untuk mengelakkan kelewatan 20 saat (timeout IPv6) di Windows / ISP tempatan
_original_getaddrinfo = socket.getaddrinfo

def _ipv4_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    return _original_getaddrinfo(host, port, socket.AF_INET, type, proto, flags)

socket.getaddrinfo = _ipv4_getaddrinfo

try:
    import requests
except ImportError:  # Membolehkan semakan luar talian tanpa requests terpasang
    requests = None

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "sinaat_data.json"
QUOTES_FILE = BASE_DIR / "sinaat_quotes.json"
GLOSSARY_FILE = BASE_DIR / "sinaat_glossary.json"
CONFIG_FILE = BASE_DIR / "config.json"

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


def tg_escape(text) -> str:
    if text is None:
        return ""
    s = str(text)
    s = s.replace(r"\'", "'").replace(r'\"', '"')
    s = s.replace("&#x27;", "'").replace("&apos;", "'")
    return html.escape(s, quote=False)


def md_to_tg_html(text: str) -> str:
    """Menukar penanda Markdown ringan dan blok nas kepada HTML Telegram yang seimbang tanpa simbol mentah."""
    out_lines = []
    for raw_line in (text or "").splitlines():
        line = re.sub(r"^\s*>\s*", "", raw_line).strip()
        if line in ("[[NAS_BOX]]", "*>*", "---", "***"):
            continue
        m_h = re.match(r"^#{1,4}\s+(.+)$", line)
        if m_h:
            line = f"**{m_h.group(1)}**"
        else:
            line = re.sub(r"^(?:\*|-)\s+(.+)$", r"• \1", line)
        esc = tg_escape(line).replace("`", "")
        esc = re.sub(r"\*\*([^\*\n]+?)\*\*", r"<b>\1</b>", esc)
        esc = re.sub(r"\*([^\*\n]+?)\*", r"<i>\1</i>", esc)
        esc = esc.replace("*", "")
        out_lines.append(esc)
    return "\n".join(out_lines)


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
    text = (
        f"<b>{tg_escape(meta.get('title', 'Ṣinā‘at al-Ḥayāh — Membina Kehidupan'))}</b>\n"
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
        "• <code>/kulit</code> — Ilustrasi &amp; huraian logik kulit buku"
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
                {"text": "🌐 Buka Web PWA", "url": "https://sinaat-al-hayah.pages.dev/"},
                {"text": "ℹ️ Panduan & Bantuan", "callback_data": "menu:help"},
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
    per_page = 3 if mode == "bilingual" else 5
    total_pages = max(1, (max_items + per_page - 1) // per_page)
    page = max(0, min(page, total_pages - 1))

    start = page * per_page
    end = min(max_items, start + per_page)

    mode_label = {"bilingual": "Dwibahasa", "malay": "Melayu", "arabic": "Arab"}[mode]
    ar_sub = f"\n🇸🇦 <b>{tg_escape(st['title_ar'])}</b>" if st.get("title_ar") else ""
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
            block.append(f"🇸🇦 {tg_escape(ar_paras[i])}")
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
    text = (
        f"💎 <b>Mutiara Kata Hikmah #{q['number']} / {len(QUOTES_DATA)}</b>\n"
        f"<i>{tg_escape(q.get('header', ''))}</i>\n"
        "────────────────────\n"
        f"🇸🇦 {tg_escape(q.get('arabic', ''))}\n\n"
        f"🇲🇾 \"{tg_escape(q.get('translation', ''))}\"\n"
        f"— <i>{tg_escape(q.get('speaker', ''))}</i>"
    )
    if q.get("dimensi_haraki"):
        text += f"\n\n🔥 <b>Dimensi Haraki:</b> {tg_escape(q['dimensi_haraki'])}"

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
    text = (
        f"📚 <b>Glosari #{g['number']} / {len(GLOSSARY_DATA)}</b> · <i>{tg_escape(g.get('category', ''))}</i>\n"
        f"<b>{tg_escape(g['term'])} — {tg_escape(g['malay'])}</b>\n"
        f"<code>Sumber: {tg_escape(g.get('source', ''))}</code>\n"
        "────────────────────\n"
        f"<b>Maksud Konsep:</b> {tg_escape(g.get('definition', ''))}"
    )
    if g.get("application"):
        text += f"\n\n🎯 <b>Aplikasi Dakwah:</b> {tg_escape(g['application'])}"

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

    buttons.append([{"text": "🏠 Menu Utama", "callback_data": "menu:home"}])
    header = f"🔍 <b>Hasil Carian:</b> <code>{tg_escape(query)}</code> ({len(hits)} teratas)\n────────────────────\n"
    return header + "\n\n".join(hits), {"inline_keyboard": buttons[:8]}


def handle_text_command(chat_id: int, text: str) -> dict:
    raw = (text or "").strip()
    parts = raw.split(maxsplit=1)
    cmd = parts[0].lower().split("@")[0] if parts else ""
    arg = parts[1].strip() if len(parts) > 1 else ""

    if cmd in ("/start", "/menu"):
        msg, kb = build_main_menu_response()
        return {"type": "message", "text": msg, "reply_markup": kb}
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
    if cmd == "/kulit":
        return {"type": "cover"}
    if cmd in ("/help", "/bantuan"):
        msg, kb = build_main_menu_response()
        return {"type": "message", "text": msg, "reply_markup": kb}

    # Jika teks biasa ditaip, anggap sebagai carian pantas
    msg, kb = search_kitab(raw)
    return {"type": "message", "text": msg, "reply_markup": kb}


def handle_callback(chat_id: int, data: str) -> dict:
    if data == "menu:home" or data == "menu:help":
        msg, kb = build_main_menu_response()
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data == "menu:bab":
        msg, kb = build_chapters_menu("ch")
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data == "menu:ringkasan":
        msg, kb = build_chapters_menu("sum")
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data in ("action:pdf_ringkasan", "action:pdf"):
        return {"type": "pdf_ringkasan"}
    if data == "action:cover":
        return {"type": "cover"}
    if data == "quote:rand":
        msg, kb = format_quote(random.randrange(len(QUOTES_DATA)))
        return {"type": "edit", "text": msg, "reply_markup": kb}
    if data == "gloss:rand":
        msg, kb = format_glossary_item(random.randrange(len(GLOSSARY_DATA)))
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

    def call(self, method: str, payload: dict, is_poll: bool = False):
        s = self.poll_session if is_poll else self.session
        timeout = 40 if is_poll else 15
        resp = s.post(f"{self.base}/{method}", json=payload, timeout=timeout)
        return resp.json()

    def send_action_result(self, chat_id: int, res: dict, message_id: int | None = None):
        if res["type"] == "cover":
            cover_path = next((p for p in COVER_CANDIDATES if p.exists()), None)
            if cover_path:
                with cover_path.open("rb") as f:
                    self.session.post(
                        f"{self.base}/sendPhoto",
                        data={"chat_id": chat_id, "caption": "🖼️ Ilustrasi Kulit Rasmi — Membina Kehidupan (Ṣinā‘at al-Ḥayāh)"},
                        files={"photo": (cover_path.name, f, "image/png")},
                        timeout=60,
                    )
            msg, kb = format_subtopic_reading(chat_id, 0, 0, 0)
            for chunk in chunk_html_message(msg):
                self.call("sendMessage", {"chat_id": chat_id, "text": chunk, "parse_mode": "HTML", "reply_markup": kb})
            return

        if res["type"] == "pdf_ringkasan":
            pdf_path = next((p for p in SUMMARY_PDF_CANDIDATES if p.exists()), None)
            if not pdf_path:
                self.call("sendMessage", {
                    "chat_id": chat_id,
                    "text": "Fail PDF Ringkasan Eksklusif sedang disiapkan. Sila layari Web PWA untuk bacaan pantas.",
                })
                return
            with pdf_path.open("rb") as f:
                self.session.post(
                    f"{self.base}/sendDocument",
                    data={
                        "chat_id": chat_id,
                        "caption": "📑 <b>Ringkasan Eksklusif & Peta Konsep Ṣinā‘at al-Ḥayāh</b>\n"
                                   "<i>Membina Kehidupan: Teori Kesetiaan, Motivasi & Strategi</i>\n"
                                   "Karya: Muḥammad Aḥmad al-Rāsyid rahimahullah",
                        "parse_mode": "HTML",
                    },
                    files={"document": (pdf_path.name, f, "application/pdf")},
                    timeout=90,
                )
            return

        chunks = chunk_html_message(res["text"])
        kb = res.get("reply_markup")

        if res["type"] == "edit" and message_id and len(chunks) == 1:
            payload = {
                "chat_id": chat_id,
                "message_id": message_id,
                "text": chunks[0],
                "parse_mode": "HTML",
            }
            if kb:
                payload["reply_markup"] = kb
            r = self.call("editMessageText", payload)
            if r.get("ok"):
                return
            # Elakkan hantar mesej baharu jika teks tidak berubah (Telegram 'message is not modified')
            desc = str(r.get("description", "")).lower()
            if "message is not modified" in desc:
                return

        for idx, chunk in enumerate(chunks):
            payload = {
                "chat_id": chat_id,
                "text": chunk,
                "parse_mode": "HTML",
            }
            if idx == len(chunks) - 1 and kb:
                payload["reply_markup"] = kb
            self.call("sendMessage", payload)


def main():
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
    print("SINAAT_BOT sedang berjalan (Pantas IPv4 + Session Pooling)...")

    def process_update(upd):
        try:
            if "message" in upd:
                msg = upd["message"]
                chat_id = msg["chat"]["id"]
                txt = msg.get("text", "")
                if txt:
                    res = handle_text_command(chat_id, txt)
                    client.send_action_result(chat_id, res)
            elif "callback_query" in upd:
                cq = upd["callback_query"]
                # Jawab callback serta-merta agar UI butang responsif <0.2s tanpa putaran
                client.call("answerCallbackQuery", {"callback_query_id": cq["id"]})
                chat_id = cq["message"]["chat"]["id"]
                msg_id = cq["message"]["message_id"]
                res = handle_callback(chat_id, cq.get("data", ""))
                client.send_action_result(chat_id, res, message_id=msg_id)
        except Exception as exc:
            print(f"[Ralat Proses Update] {exc}")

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
            print("SINAAT_BOT dihentikan.")
            executor.shutdown(wait=False)
            break
        except Exception as exc:
            print(f"[Ralat Polling] {exc}")
            time.sleep(3)


if __name__ == "__main__":
    main()
