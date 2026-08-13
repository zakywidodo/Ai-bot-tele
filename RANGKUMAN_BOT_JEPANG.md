# 🇯🇵🤖 Rangkuman Proyek: Bot Telegram Belajar Bahasa Jepang AI (@belajar_jepang_ai_bot)

Dokumen ini merangkum seluruh arsitektur, konfigurasi, fitur utama, serta panduan operasional proyek **Belajar Jepang AI Bot**.

---

## 📌 Ringkasan Proyek

- **Nama Bot Telegram**: `belajar_jepang_ai_bot`
- **Username Telegram**: [@belajar_jepang_ai_bot](https://t.me/belajar_jepang_ai_bot)
- **Teknologi**: Node.js (ES Module), **grammY Framework**, **Google Gemini AI SDK (`@google/genai`)**
- **Model AI**: `gemini-3-flash-preview`
- **Fokus Utama**: Menjadi **Tanaka Sensei (田中先生)** - asisten penerjemah dan pembimbing belajar Bahasa Jepang interaktif bagi pembelajar Indonesia dari tingkat dasar (N5).

---

## ✨ Fitur & Keunggulan Utama

### 1. 💬 Penerjemah & Chat Tanaka Sensei AI
- **Penerjemahan Bahasa Indonesia ➔ Jepang**: Mengubah kalimat Bahasa Indonesia menjadi Bahasa Jepang (Kanji & Hiragana/Katakana).
- **Transliterasi Romaji**: Menyediakan cara membaca huruf latin.
- **Bedah Kosa Kata & Partikel (Grammar Breakdown)**: Membedah kata demi kata serta penjelasan partikel dasar seperti `は`, `が`, `を`, `に`, `です`, `ます`.
- **Latihan Percakapan Interaktif**: Tanaka Sensei selalu memberikan 1 pertanyaan balik sederhana dalam bahasa Jepang untuk melatih pengguna merespon secara bertahap.

### 2. 🔍 Bedah Kalimat / Grammar (`/explain`)
- Fitur analisis kalimat spesifik untuk membedah struktur gramatika, partikel, jenis kata, dan contoh kalimat serupa.

### 3. 🎯 Kuis Interaktif Stateless (`/quiz`)
- **Bebas Kadaluarsa (Stateless System)**: Jawaban kuis tertanam di tombol callback data (`ans_<correctIdx>_<selectedIdx>`), sehingga tombol kuis tidak akan pernah kadaluarsa meskipun bot di-restart.
- **Kategori Kuis**: Hiragana & Katakana, JLPT N5, JLPT N4, JLPT N3-N1, dan Kuis AI Realtime.
- **Perhitungan Skor**: Poin akumulasi (+10 poin per jawaban benar) dan akurasi yang tersimpan di database lokal.

### 4. ⚙️ Pengaturan Fleksibel (`/settings`)
- Opsi mengubah target level JLPT (N5 - N1).
- Toggle Tampilkan/Sembunyikan Romaji (ON/OFF).
- Tombol reset riwayat percakapan.

### 5. 🛡️ Penanganan Format Teks Bebas Bintang (`*`)
- Modul `cleanTextAndFormat` mengonversi teks ke HTML Telegram yang bersih.
- Menghapus tanda bintang (`*`) dan menggantinya dengan cetak tebal HTML (`<b>...</b>`) serta simbol poin bulat (`•`) agar tampilan rapi dan tidak pernah mengalami crash parse error.

---

## 🛠️ Konfigurasi Variabel Lingkungan (`.env`)

File [.env](file:///d:/Proyek/Bot%20Jepang/.env) menyimpan kredensial aman:

```env
# Telegram Bot Token dari BotFather
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here

# Google Gemini API Key dari Google AI Studio
GEMINI_API_KEY=your_gemini_api_key_here
```

---

## 📁 Struktur Folder Proyek

```
Bot Jepang/
├── .env                    # Variabel lingkungan (Token & Key)
├── .env.example            # Template file variabel lingkungan
├── .gitignore              # Mengabaikan node_modules, .env, & data lokal
├── package.json            # Dependensi (grammy, @google/genai, dotenv)
├── README.md               # Dokumentasi umum
├── RANGKUMAN_BOT_JEPANG.md # Dokumen rangkuman proyek ini
├── data/
│   └── users.json          # Database JSON lokal profil & statistik user
└── src/
    ├── index.js            # Entry point & router perintah Telegram
    ├── handlers/
    │   └── quizHandler.js  # Sistem kuis stateless & bank soal
    ├── keyboards/
    │   └── menus.js        # UI Inline & Reply Keyboards Telegram
    ├── services/
    │   ├── aiService.js    # Service integrasi Gemini AI (gemini-3-flash-preview)
    │   └── dbService.js    # Service database JSON lokal
    └── utils/
        └── telegramHelper.js # Helper pengiriman HTML & pembersih tanda bintang (*)
```

---

## 📱 Perintah Telegram (Bot Commands)

| Perintah | Deskripsi |
| :--- | :--- |
| `/start` | Menyapa pengguna & membuka Menu Navigasi Utama |
| `/sensei` | Mengaktifkan Mode Chat Bebas / Penerjemah Tanaka Sensei |
| `/explain <kalimat>` | Membedah struktur kalimat & partikel Bahasa Jepang |
| `/quiz` | Membuka Menu Kuis Interaktif (Kana, JLPT, & AI) |
| `/settings` | Membuka Pengaturan Level JLPT & Opsi Romaji |
| `/score` | Menampilkan Profil, Poin, & Akurasi Kuis |
| `/help` | Menampilkan Panduan Penggunaan Bot |

---

## 🚀 Cara Menjalankan Bot

1. **Jalankan Bot (Produksi)**:
   ```bash
   npm start
   ```

2. **Jalankan Bot Mode Pengembang (Auto-Reload)**:
   ```bash
   npm run dev
   ```

---

*Disusun pada 12 Agustus 2026.*
