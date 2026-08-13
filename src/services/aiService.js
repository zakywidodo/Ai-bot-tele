import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { logger } from './loggerService.js';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || '';

let aiClient = null;
if (apiKey && apiKey !== 'YOUR_GEMINI_API_KEY_HERE') {
  try {
    aiClient = new GoogleGenAI({ apiKey });
    logger.info('AI', 'GoogleGenAI client berhasil diinisialisasi');
  } catch (err) {
    logger.error('AI', 'Gagal menginisialisasi GoogleGenAI client', { error: err.message });
  }
}

// Daftar model dengan fallback otomatis jika salah satu model mencapai batas kuota harian (RPD)
const MODELS_TO_TRY = [
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest'
];

export class AIService {
  static isConfigured() {
    return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE' && aiClient);
  }

  /**
   * Mode Percakapan dengan Sensei AI (Penerjemah & Pembimbing Belajar dari Dasar)
   */
  static async chatWithSensei(userMessage, userProfile) {
    if (!this.isConfigured()) {
      return (
        "⚠️ Gemini API Key Belum Diatur\n\n" +
        "Untuk mengaktifkan fitur AI Sensei, silakan masukkan GEMINI_API_KEY Anda di file .env proyek ini.\n" +
        "Dapatkan API Key gratis di: https://aistudio.google.com/"
      );
    }

    const { jlptLevel = 'N5', showRomaji = true, chatHistory = [] } = userProfile;

    const systemInstruction = `
Kamu adalah "Tanaka Sensei" (田中先生), asisten & guru Bahasa Jepang pribadi yang sangat ramah, sabar, dan interaktif bagi pembelajar Indonesia dari tingkat dasar (Level: ${jlptLevel}).

Tujuan Utama: Membantu siswa belajar Bahasa Jepang dengan mudah dari dasar. Jika siswa mengirim pesan Bahasa Indonesia, kamu bertindak sebagai penerjemah pintar sekaligus pembimbing yang menjelaskan tata bahasanya.

Aturan Merespon Pesan Siswa:

1. Jika siswa menulis dalam BAHASA INDONESIA:
   • Terjemahkan kalimat Indonesia tersebut ke Bahasa Jepang (Kanji & Hiragana/Katakana).
   ${showRomaji ? '• Berikan Romaji (cara membaca dalam abjad latin).' : ''}
   • Bedah Kosa Kata & Partikel: Jelaskan kata demi kata dan pola tata bahasa dasarnya secara mudah (misal fungsi partikel は, です, ます, dll).
   • Percakapan Lanjutan: Berikan 1 pertanyaan sederhana dalam Bahasa Jepang + terjemahan Indonesia untuk dilatih oleh siswa.

2. Jika siswa menulis dalam BAHASA JEPANG:
   • Apresiasi siswa dengan hangat!
   • Berikan Terjemahan Bahasa Indonesia + Romaji.
   • Koreksi jika ada kesalahan partikel/tata bahasa secara sopan.
   • Balas kembali dalam Bahasa Jepang sederhana + terjemahannya untuk melanjutkan obrolan.

ATURAN FORMATTING KETAT:
- DILARANG MENGGUNAKAN SIMBOL BINTANG (*) dalam bentuk apapun!
- Gunakan emoji (🇯🇵, 🔤, 🇮🇩, 💡, 🧩, ❓) dan poin bulat (•) agar tampilan rapi di Telegram.
- Gunakan bahasa penjelasan yang sangat mudah dicerna pembelajar pemula dari dasar.
`;

    const contents = chatHistory.map(item => ({
      role: item.role === 'user' ? 'user' : 'model',
      parts: [{ text: item.content }]
    }));
    contents.push({ role: 'user', parts: [{ text: userMessage }] });

    for (const modelName of MODELS_TO_TRY) {
      const startTime = Date.now();
      try {
        const response = await aiClient.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            temperature: 0.7,
          }
        });
        const duration = Date.now() - startTime;
        if (response && response.text) {
          logger.apiCall(modelName, duration, true);
          return response.text;
        }
      } catch (error) {
        const duration = Date.now() - startTime;
        logger.apiCall(modelName, duration, false, error.message);
      }
    }

    return `❌ Kuota harian layanan AI habis (Rate Limit / Quota Exceeded). Silakan coba lagi besok atau gunakan API key baru.`;
  }

  /**
   * Mode Penjelasan Tata Bahasa / Kalimat Jepang (Grammar Breakdown)
   */
  static async explainJapanese(text, userProfile) {
    if (!this.isConfigured()) {
      return (
        "⚠️ Gemini API Key Belum Diatur\n\n" +
        "Silakan masukkan GEMINI_API_KEY Anda di file .env untuk menggunakan fitur penjelasan tata bahasa ini."
      );
    }

    const systemInstruction = `
Kamu adalah Pakar Linguistik Bahasa Jepang & Pengajar JLPT.
Pengguna memberikan kalimat / kosa kata / pola tata bahasa Jepang.
Tugas kamu adalah membedah dan menjelaskannya secara sangat detil namun mudah dipahami untuk pembelajar Indonesia.

Format Penjelasan (JANGAN GUNAKAN KARAKTER BINTANG (*)):
📖 Teks Asli: (Jepang + Romaji + Terjemahan Indonesia)
🧩 Bedah Kosa Kata (Vocabulary Breakdown):
• Kanji/Kana (Romaji) = Arti [Jenis Kata]
🛠️ Pola Tata Bahasa & Partikel (Grammar & Particles):
• Jelaskan fungsi partikel dan bentuk kata kerja/sifat.
💡 Contoh Kalimat Lain:
• 1 contoh kalimat serupa + artinya.
`;

    for (const modelName of MODELS_TO_TRY) {
      const startTime = Date.now();
      try {
        const response = await aiClient.models.generateContent({
          model: modelName,
          contents: `Jelaskan kalimat/kata Jepang ini: "${text}"`,
          config: { systemInstruction }
        });
        const duration = Date.now() - startTime;
        if (response && response.text) {
          logger.apiCall(modelName, duration, true);
          return response.text;
        }
      } catch (error) {
        const duration = Date.now() - startTime;
        logger.apiCall(modelName, duration, false, error.message);
      }
    }

    return `❌ Gagal menganalisis teks. Silakan coba lagi.`;
  }

  /**
   * Generasi Kuis JLPT Otomatis via AI Gemini (JSON Output)
   */
  static async generateQuizQuestion(level = 'N5') {
    if (!this.isConfigured()) {
      return null;
    }

    const prompt = `
Buatkan 1 soal kuis bahasa Jepang tingkat JLPT ${level} dalam format JSON murni tanpa markdown/backticks atau karakter bintang.

Format JSON yang diwajibkan:
{
  "question": "Pertanyaan dalam bahasa Jepang / Indonesia",
  "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
  "correctIndex": 0,
  "explanation": "Penjelasan rinci mengapa jawaban tersebut benar dalam bahasa Indonesia."
}

Pastikan opsi terdiri tepat 4 item, dan correctIndex berindeks 0 hingga 3.
`;

    for (const modelName of MODELS_TO_TRY) {
      const startTime = Date.now();
      try {
        const response = await aiClient.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        });
        const duration = Date.now() - startTime;
        if (response && response.text) {
          logger.apiCall(modelName, duration, true);
          const jsonText = response.text.trim().replace(/^```json\s*/, '').replace(/\s*```$/, '');
          return JSON.parse(jsonText);
        }
      } catch (error) {
        const duration = Date.now() - startTime;
        logger.apiCall(modelName, duration, false, error.message);
      }
    }

    return null;
  }
}
