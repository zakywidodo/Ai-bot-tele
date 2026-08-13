import { AIService } from '../services/aiService.js';
import { safeReply, safeEditMessageText } from '../utils/telegramHelper.js';
import { InlineKeyboard } from 'grammy';

// Bank Soal Bawaan (Hiragana, Katakana, N5, N4)
const BUILTIN_QUIZZES = {
  kana: [
    {
      question: "Apa bacaan dari karakter Hiragana berikut: あ ?",
      options: ["a", "i", "u", "e"],
      correctIndex: 0,
      explanation: "あ dibaca 'a'. Merupakan huruf vokal pertama dalam Hiragana."
    },
    {
      question: "Manakah karakter Katakana untuk suara 'KA' ?",
      options: ["カ", "キ", "ク", "ケ"],
      correctIndex: 0,
      explanation: "カ adalah Katakana untuk 'ka'. キ=ki, ク=ku, ケ=ke."
    },
    {
      question: "Apa bacaan dari Katakana berikut: サクラ ?",
      options: ["Sakura", "Samurai", "Sayonara", "Sashimi"],
      correctIndex: 0,
      explanation: "サ (Sa) ク (Ku) ラ (Ra) = Sakura (Bunga Sakura)."
    },
    {
      question: "Manakah karakter Hiragana untuk suara 'TSU' ?",
      options: ["つ", "ち", "た", "て"],
      correctIndex: 0,
      explanation: "つ adalah 'tsu'. ち=chi, た=ta, て=te."
    }
  ],
  N5: [
    {
      question: "Pilihlah partikel yang tepat:\nわたし ___ たなか です。(Saya adalah Tanaka.)",
      options: ["は (wa)", "が (ga)", "を (o)", "に (ni)"],
      correctIndex: 0,
      explanation: "Partikel は (dibaca wa) digunakan sebagai penanda topik kalimat."
    },
    {
      question: "Apa arti dari kosa kata berikut: 本 (ほん / Hon) ?",
      options: ["Buku", "Pena", "Meja", "Tas"],
      correctIndex: 0,
      explanation: "本 (ほん / Hon) artinya adalah Buku."
    },
    {
      question: "Bentuk lampau sopan dari kata kerja たべます (Tabemasu - Makan) adalah...",
      options: ["たべました (Tabemashita)", "たべません (Tabemasen)", "たべたい (Tabetai)", "たべる (Taberu)"],
      correctIndex: 0,
      explanation: "Kata kerja bentuk sopan positif lampau diakhiri dengan ~ました (~mashita)."
    },
    {
      question: "Arti dari ungkapan おはようございます (Ohayou gozaimasu) adalah...",
      options: ["Selamat pagi", "Selamat siang", "Selamat malam", "Terima kasih"],
      correctIndex: 0,
      explanation: "おはようございます adalah salam 'Selamat Pagi' dalam bentuk sopan."
    }
  ],
  N4: [
    {
      question: "Pilihlah bentuk kata kerja yang tepat untuk menyatakan 'Boleh' (Izin):\nここで 写真を ___ も いいですか。",
      options: ["とっても", "とって", "とり", "とる"],
      correctIndex: 0,
      explanation: "Pola kalimat izin: Kata kerja bentuk -te + mo ii desu ka (〜てもいいですか)."
    },
    {
      question: "Apa arti dari pola tata bahasa 〜なければなりません (~nakereba narimasen) ?",
      options: ["Harus / Wajib dilakukan", "Boleh dilakukan", "Tidak boleh dilakukan", "Sebaiknya dilakukan"],
      correctIndex: 0,
      explanation: "〜なければなりません berarti 'harus / wajib dilakukan'."
    }
  ]
};

/**
 * Keyboard Pilihan Jawaban Kuis (Stateless Format: ans_<correctIdx>_<selectedIdx>)
 */
export function buildStatelessQuizKeyboard(correctIndex, options) {
  const keyboard = new InlineKeyboard();
  const optionLabels = ['A', 'B', 'C', 'D'];

  options.forEach((optText, index) => {
    const label = `${optionLabels[index]}. ${optText}`;
    // Format callback_data: ans_<correctIndex>_<selectedIndex>
    keyboard.text(label, `ans_${correctIndex}_${index}`).row();
  });

  return keyboard;
}

export class QuizHandler {
  /**
   * Mengirimkan kuis ke pengguna
   */
  static async sendQuiz(ctx, category, userProfile) {
    let quizQuestion = null;

    if (category === 'ai') {
      await safeReply(ctx, "🤖 *Membuat soal kuis AI realtime... Mohon tunggu sebentar...*");
      quizQuestion = await AIService.generateQuizQuestion(userProfile.jlptLevel || 'N5');
    }

    if (!quizQuestion) {
      const pool = BUILTIN_QUIZZES[category] || BUILTIN_QUIZZES.N5;
      const randomIndex = Math.floor(Math.random() * pool.length);
      quizQuestion = pool[randomIndex];
    }

    const keyboard = buildStatelessQuizKeyboard(quizQuestion.correctIndex, quizQuestion.options);

    const messageText = (
      `🎯 **KUIS BAHASA JEPANG** (${category.toUpperCase()})\n\n` +
      `❓ **Soal:**\n${quizQuestion.question}\n\n` +
      `Pilihlah salah satu jawaban di bawah ini:`
    );

    await safeReply(ctx, messageText, {
      reply_markup: keyboard
    });
  }

  /**
   * Memproses jawaban kuis (Stateless, tidak akan pernah kadaluarsa)
   */
  static async handleAnswer(ctx, correctIndex, selectedIndex, db) {
    const isCorrect = Number(selectedIndex) === Number(correctIndex);

    // Catat statistik di database
    const updatedUser = db.recordQuizResult(ctx.from.id, isCorrect);

    const statusHeader = isCorrect
      ? "🎉 **JAWABAN BENAR! (+10 Poin)**"
      : "❌ **JAWABAN KURANG TEPAT**";

    const resultMessage = (
      `${statusHeader}\n\n` +
      `📊 **Statistik Anda Saat Ini:**\n` +
      `• Total Kuis: **${updatedUser.quizStats.total}**\n` +
      `• Benar: **${updatedUser.quizStats.correct}**\n` +
      `• Total Skor: **${updatedUser.quizStats.score} Poin**\n\n` +
      `Pilih tombol di bawah untuk melanjutkan kuis berikutnya:`
    );

    await ctx.answerCallbackQuery({
      text: isCorrect ? "🎉 JAWABAN BENAR! +10 Poin" : "❌ Jawaban kurang tepat!"
    });

    await safeEditMessageText(ctx, resultMessage, {
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🔄 Soal Kuis Lainnya', callback_data: 'start_quiz_N5' },
            { text: '🤖 Kuis AI Realtime', callback_data: 'start_quiz_ai' }
          ],
          [{ text: '🔙 Menu Utama', callback_data: 'back_to_main' }]
        ]
      }
    });
  }
}
