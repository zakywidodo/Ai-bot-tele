# Product Requirements Document (PRD)
## Belajar Jepang AI Bot — Tanaka Sensei (田中先生)

| | |
|---|---|
| **Nama Produk** | Belajar Jepang AI Bot (@belajar_jepang_ai_bot) |
| **Versi Dokumen** | 1.0 |
| **Tanggal** | 12 Agustus 2026 |
| **Status** | Draft — untuk direview |
| **Pemilik Produk** | *(isi nama Anda)* |
| **Platform** | Telegram Bot (Node.js, ES Module, grammY, Google Gemini AI) |

---

## 1. Ringkasan Eksekutif

Belajar Jepang AI Bot adalah asisten belajar Bahasa Jepang berbasis Telegram yang diperankan oleh persona **Tanaka Sensei**. Bot ini menargetkan pembelajar Indonesia pemula (setara JLPT N5) yang membutuhkan cara belajar yang murah, personal, dan bisa diakses kapan saja lewat aplikasi yang sudah mereka pakai sehari-hari (Telegram).

Nilai inti produk: menggabungkan **penerjemahan kontekstual**, **penjelasan tata bahasa (grammar breakdown)**, dan **kuis interaktif berbasis skor** dalam satu chatbot bertenaga Gemini AI, tanpa memerlukan instalasi aplikasi baru.

---

## 2. Latar Belakang & Masalah yang Diselesaikan

**Masalah pengguna:**
- Belajar bahasa asing secara mandiri sering terhenti karena tidak ada teman latihan percakapan yang sabar dan tersedia 24/7.
- Aplikasi belajar bahasa mainstream (Duolingo, dsb.) kurang fokus pada penjelasan gramatika Jepang yang mendalam (partikel, struktur kalimat) dengan bahasa pengantar Indonesia.
- Pembelajar pemula kesulitan memvalidasi hasil terjemahan mereka sendiri secara instan.

**Peluang:**
- Telegram sudah menjadi platform yang familiar dan ringan (low friction — tidak perlu install aplikasi terpisah).
- Model AI generatif (Gemini) memungkinkan respons personal dan penjelasan dinamis, bukan konten statis.

---

## 3. Tujuan Produk (Goals)

### 3.1 Tujuan Bisnis/Produk
1. Menjadi alat bantu belajar Jepang harian yang digunakan berulang (retensi), bukan sekadar dicoba sekali.
2. Membangun kebiasaan belajar melalui gamifikasi (skor, akurasi, level JLPT).
3. Menyediakan pengalaman belajar personal tanpa biaya infrastruktur tinggi (arsitektur ringan: JSON lokal, single bot instance).

### 3.2 Tujuan Pengguna
1. Bisa menerjemahkan kalimat Indonesia → Jepang dengan penjelasan, bukan hanya hasil mentah.
2. Memahami *kenapa* sebuah kalimat disusun seperti itu (partikel, struktur).
3. Melatih diri secara bertahap lewat kuis dan percakapan interaktif.

### 3.3 Non-Goals (di luar cakupan versi ini)
- Bukan pengganti kelas dengan guru manusia bersertifikat.
- Tidak menargetkan level di atas N1 secara mendalam (fokus N5–N3).
- Tidak menyediakan sertifikasi resmi JLPT.
- Tidak ada fitur pembayaran/monetisasi di versi ini (asumsi: gratis).

---

## 4. Target Pengguna & Persona

| Persona | Deskripsi | Kebutuhan Utama |
|---|---|---|
| **Pemula Total** | Belum kenal huruf Jepang sama sekali | Belajar Hiragana/Katakana, romaji aktif |
| **Pembelajar N5–N4** | Sudah kenal dasar, ingin memperkuat tata bahasa | Grammar breakdown, latihan partikel |
| **Self-learner Persiapan JLPT** | Belajar mandiri untuk ujian | Kuis kategori JLPT, tracking skor/akurasi |

---

## 5. Ruang Lingkup Fitur (Scope)

### 5.1 Fitur Inti (In Scope — sudah ada di progres saat ini)

#### F1. Chat & Terjemahan Tanaka Sensei (`/sensei`)
- **Deskripsi:** Mode chat bebas dengan persona AI "Tanaka Sensei".
- **User story:** *Sebagai pembelajar, saya ingin mengetik kalimat Indonesia dan mendapat terjemahan Jepang (Kanji + Kana) beserta romaji, agar saya bisa langsung memahami cara membaca dan menulisnya.*
- **Acceptance criteria:**
  - Input teks Indonesia → output: teks Jepang (Kanji/Hiragana/Katakana), romaji, dan breakdown kosakata/partikel.
  - Setiap respons diakhiri 1 pertanyaan balik sederhana berbahasa Jepang untuk memancing latihan aktif.
  - Riwayat percakapan tersimpan dalam sesi agar konteks tidak hilang.

#### F2. Bedah Kalimat / Grammar (`/explain <kalimat>`)
- **User story:** *Sebagai pembelajar, saya ingin memasukkan satu kalimat Jepang dan mendapat analisis struktur gramatikanya, agar saya paham pola kalimat tersebut untuk dipakai ulang.*
- **Acceptance criteria:**
  - Output mencakup: jenis kata per token, fungsi partikel, pola kalimat, dan minimal 1 contoh kalimat serupa.

#### F3. Kuis Interaktif Stateless (`/quiz`)
- **User story:** *Sebagai pembelajar, saya ingin mengerjakan kuis pilihan ganda dan langsung tahu jawaban benar/salah, tanpa takut tombol kuis kedaluwarsa jika bot restart.*
- **Acceptance criteria:**
  - Kategori: Hiragana & Katakana, JLPT N5, N4, N3–N1, dan Kuis AI Realtime.
  - Jawaban dikodekan dalam `callback_data` (format `ans_<correctIdx>_<selectedIdx>`) — stateless, tahan restart.
  - Jawaban benar menambah +10 poin, tersimpan ke `data/users.json`.

#### F4. Pengaturan (`/settings`)
- **User story:** *Sebagai pengguna, saya ingin mengatur level JLPT target dan tampilan romaji, agar materi sesuai kemampuan saya.*
- **Acceptance criteria:**
  - Toggle level N5–N1.
  - Toggle romaji ON/OFF.
  - Tombol reset riwayat percakapan.

#### F5. Skor & Profil (`/score`)
- Menampilkan total poin, akurasi kuis, dan level JLPT aktif pengguna.

#### F6. Bantuan (`/help`) & Onboarding (`/start`)
- Menyapa pengguna baru dan menampilkan menu navigasi utama.

#### F7. Formatter Teks Aman
- **Deskripsi teknis:** Modul `cleanTextAndFormat` mengonversi output AI (yang kadang memakai markdown `*`) menjadi HTML Telegram valid (`<b>`, bullet `•`), mencegah *parse error* saat `sendMessage`.
- **Acceptance criteria:** Tidak ada crash `400: can't parse entities` pada pesan apa pun yang dikirim ke Telegram API.

### 5.2 Kandidat Fitur Versi Berikutnya (Out of Scope untuk v1, tapi direkomendasikan)
- Leaderboard/peringkat antar pengguna (kompetisi sosial).
- Reminder harian ("streak" belajar, notifikasi push).
- Latihan mendengarkan (voice/TTS) menggunakan audio Jepang.
- Flashcard spaced-repetition (SRS) untuk kosakata yang sering salah.
- Ekspor progres belajar (misal ke PDF/laporan mingguan).
- Multi-user database yang lebih skalabel (migrasi dari JSON lokal ke SQLite/Postgres) jika jumlah user bertumbuh.

---

## 6. Alur Pengguna (User Flow) — Ringkas

```
/start
  └── Menu Utama
        ├── /sensei → Mode chat & terjemahan bebas → (loop tanya-jawab)
        ├── /explain <kalimat> → Analisis gramatika sekali jalan
        ├── /quiz → Pilih kategori → Jawab (inline button) → Skor +10 jika benar
        ├── /settings → Ubah level JLPT / toggle romaji / reset histori
        ├── /score → Lihat poin & akurasi
        └── /help → Panduan penggunaan
```

---

## 7. Kebutuhan Non-Fungsional

| Aspek | Kebutuhan |
|---|---|
| **Reliabilitas** | Kuis harus tetap berfungsi meski bot restart (sudah tercapai lewat desain stateless). |
| **Keamanan** | Kredensial (`TELEGRAM_BOT_TOKEN`, `GEMINI_API_KEY`) wajib disimpan di `.env` dan **tidak pernah** di-commit ke repo publik / dibagikan di dokumen. |
| **Performa** | Respons AI idealnya < 5 detik agar pengalaman chat terasa natural. |
| **Skalabilitas** | `data/users.json` cukup untuk skala kecil; perlu migrasi ke database relasional bila pengguna aktif > beberapa ratus. |
| **Ketahanan Error** | Semua pesan HTML harus lolos sanitasi `cleanTextAndFormat` sebelum dikirim, untuk mencegah crash Telegram API. |
| **Biaya** | Model `gemini-3-flash-preview` dipilih untuk efisiensi biaya/latensi dibanding model yang lebih besar. |

---

## 8. Arsitektur Teknis (Ringkasan)

- **Bahasa/Runtime:** Node.js (ES Module)
- **Framework Bot:** grammY
- **AI Engine:** Google Gemini AI SDK (`@google/genai`), model `gemini-3-flash-preview`
- **Database:** JSON lokal (`data/users.json`) — profil, skor, akurasi
- **Struktur folder:** modular — `handlers/` (logika kuis), `keyboards/` (UI inline/reply), `services/` (integrasi AI & DB), `utils/` (helper format teks)

---

## 9. Metrik Keberhasilan (Success Metrics / KPI)

| Metrik | Target Awal (contoh, sesuaikan) |
|---|---|
| Pengguna aktif mingguan (WAU) | *(tentukan target)* |
| Rata-rata kuis diselesaikan per pengguna/minggu | *(tentukan target)* |
| Retensi 7 hari (D7) | *(tentukan target)* |
| Akurasi rata-rata jawaban kuis | Sebagai indikator efektivitas belajar, bukan target tinggi/rendah mutlak |
| Error rate pengiriman pesan (parse error) | 0% |

---

## 10. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Ketergantungan pada satu model AI pihak ketiga | Downtime/perubahan harga Gemini memengaruhi seluruh fitur inti | Abstraksi `aiService.js` agar mudah ganti provider bila perlu |
| Database JSON lokal tidak scalable | Data corrupt/lambat saat user bertambah | Rencanakan migrasi ke DB relasional saat traffic naik |
| Kualitas output AI tidak konsisten (halusinasi gramatika) | Pengguna belajar hal salah | Tambahkan disclaimer, kumpulkan feedback pengguna untuk QA konten |

---

## 11. Roadmap Singkat (Usulan)

| Fase | Fokus |
|---|---|
| **v1 (saat ini)** | Chat sensei, explain, quiz stateless, settings, score — sudah berjalan |
| **v1.1** | Perbaikan reliabilitas, logging error, monitoring biaya API |
| **v1.2** | Streak/reminder harian, leaderboard sederhana |
| **v2** | Migrasi database, fitur listening/TTS, flashcard SRS |

---

## 12. Open Questions (perlu diputuskan bersama)

1. Apakah bot akan tetap gratis selamanya, atau ada rencana monetisasi (misal limit harian free + premium)?
2. Berapa target skala pengguna dalam 3–6 bulan ke depan? (menentukan urgensi migrasi database)
3. Apakah perlu dukungan bahasa daerah/Inggris selain Bahasa Indonesia sebagai pengantar?
4. Siapa yang bertanggung jawab mem-validasi kebenaran konten gramatika yang dihasilkan AI?

---

*Dokumen ini disusun berdasarkan rangkuman progres proyek per 12 Agustus 2026 dan dapat diperbarui seiring perkembangan fitur.*
