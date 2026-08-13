# 🇯🇵🤖 Bot Telegram Belajar Bahasa Jepang AI (@belajar_jepang_ai_bot)

Bot Telegram pintar berbasis Node.js, **grammY Framework**, dan **Google Gemini AI** yang dirancang sebagai **Tanaka Sensei (田中先生)** - asisten dan guru Bahasa Jepang interaktif pribadi.

---

## ✨ Fitur Utama

- 💬 **Tanaka Sensei AI Chat**: Percakapan Bahasa Jepang interaktif secara realtime dengan respon berformat Kanji/Kana, Romaji, Terjemahan Bahasa Indonesia, serta koreksi tata bahasa otomatis.
- 🔍 **Bedah Kalimat & Grammar**: Analisis struktur kalimat Jepang, penjelasan kosa kata, pembelahan partikel, dan contoh kalimat serupa.
- 🎯 **Kuis Interaktif (JLPT & Kana)**: Soal latihan pilihan ganda Hiragana, Katakana, N5, N4, N3-N1, serta kuis acak hasil generasi AI secara realtime.
- 📊 **Pelacakan Poin & Skor**: Sistem poin dan akurasi kuis pengguna yang tersimpan secara otomatis.
- ⚙️ **Pengaturan Fleksibel**: Bebas memilih target level JLPT (N5 - N1) dan beralih opsi transliterasi Romaji (ON/OFF).

---

## 🚀 Cara Menginstall & Menjalankan Bot

### 1. Prasyarat
- **Node.js** (Versi 18 ke atas)
- **Token Telegram Bot** dari [@BotFather](https://t.me/BotFather)
- **Google Gemini API Key** dari [Google AI Studio](https://aistudio.google.com/)

### 2. Instalasi Dependensi
Buka terminal di folder proyek ini dan jalankan:
```bash
npm install
```

### 3. Konfigurasi Variabel Lingkungan (.env)
Buka file `.env` dan masukkan API Key Anda:
```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Menjalankan Bot
Untuk menjalankan bot dalam mode produksi:
```bash
npm start
```

Untuk menjalankan bot dalam mode pengembang (auto-reload saat file diubah):
```bash
npm run dev
```

---

## 📱 Daftar Perintah Telegram (Commands)

- `/start` - Menampilkan ucapan selamat datang & Menu Utama Navigasi.
- `/sensei` - Masuk ke mode Chat Bebas bersama Tanaka Sensei AI.
- `/explain <kalimat>` - Membedah kalimat dan penjelasan tata bahasa.
- `/quiz` - Membuka menu kuis interaktif JLPT & Kana.
- `/settings` - Pengaturan level JLPT & Opsi Tampilan Romaji.
- `/score` - Melihat profil, jumlah poin, dan statistik kuis.
- `/help` - Panduan penggunaan bot.

---

## 📁 Struktur Folder Proyek

```
Bot Jepang/
├── .env                # Variabel lingkungan (Token & API Key)
├── .env.example        # Template variabel lingkungan
├── package.json        # Dependensi dan script Node.js
├── README.md           # Dokumen panduan
├── data/               # Penyimpanan database JSON lokal
│   └── users.json
└── src/
    ├── index.js        # Controller & Entry point Telegram Bot
    ├── handlers/
    │   └── quizHandler.js  # Pengelola kuis & bank soal
    ├── keyboards/
    │   └── menus.js        # Desain Inline & Reply Keyboards
    └── services/
        ├── aiService.js    # Service integrasi Google Gemini AI
        └── dbService.js    # Service database profil & preferensi user
```

---

## 🛡️ Keamanan & Lisensi
Didistribusikan di bawah Lisensi MIT. Jangan membagikan token `.env` Anda ke repositori publik!
