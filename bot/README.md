# SINAAT_BOT — Bot Telegram Kitab *Ṣinā‘at al-Ḥayāh*

Bot Telegram interaktif untuk membaca, mencari, dan mendalami kitab ***Ṣinā‘at al-Ḥayāh* (Membina Kehidupan)** karya **Muḥammad Aḥmad al-Rāsyid**.

## Pemasangan & Persediaan
1. Pasang kebergantungan Python:
   ```bash
   pip install -r requirements.txt
   ```
2. Tetapkan token Telegram anda sama ada melalui pembolehubah persekitaran:
   - `TELEGRAM_BOT_TOKEN_SINAAT` (disyorkan), atau
   - salin `config.json.example` kepada `config.json` dan masukkan token anda.

3. Jalankan bot:
   ```bash
   python bot.py
   ```
   Atau klik dua kali `start_bot.bat`.

## Arahan Bot
- `/start` atau `/menu` — Papar menu utama interaktif
- `/bab` — Senarai 11 bahagian kitab dan subtajuk bacaan
- `/ringkasan` — Ringkasan Eksklusif & Kunci Amal Haraki setiap bab
- `/mutiara [kata]` — Papar atau cari 60 Mutiara Kata Hikmah
- `/glosari [kata]` — Papar atau cari 45 Glosari Istilah
- `/cari [kata kunci]` — Carian penuh teks Arab/Melayu, mutiara & istilah
- `/nota [1-89]` — Semak nota kaki mengikut nombor
- `/pdf` — Muat turun naskhah PDF kitab lengkap
