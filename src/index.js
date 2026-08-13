import { Bot } from 'grammy';
import dotenv from 'dotenv';
import { db } from './services/dbService.js';
import { AIService } from './services/aiService.js';
import { QuizHandler } from './handlers/quizHandler.js';
import { logger } from './services/loggerService.js';
import { safeReply, safeEditMessageText } from './utils/telegramHelper.js';
import {
  buildMainMenuKeyboard,
  buildMainInlineMenu,
  buildSettingsKeyboard,
  buildQuizMenuKeyboard
} from './keyboards/menus.js';

dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token || token === 'your_telegram_bot_token_here') {
  logger.error('BOT', 'TELEGRAM_BOT_TOKEN belum diisi di file .env!');
  process.exit(1);
}

const bot = new Bot(token);

// ==========================================
// 1. HANDLER PERINTAH UTAMA (COMMANDS)
// ==========================================

// /start - Menyapa pengguna & menampilkan menu utama
bot.command('start', async (ctx) => {
  const user = db.getUser(ctx.from.id);
  db.setMode(ctx.from.id, 'menu');
  db.setDisplayName(ctx.from.id, ctx.from.first_name || 'Teman');
  db.recordDailyActivity(ctx.from.id);
  logger.userAction(ctx.from.id, 'START', { name: ctx.from.first_name });

  const streak = user.streak || { current: 0, longest: 0 };

  const welcomeText = (
    `🌸 Konnichiwa, ${ctx.from.first_name || 'Teman'}! (こんにちは!)\n\n` +
    `Selamat datang di Belajar Jepang AI Bot 🇯🇵🤖\n` +
    `Saya adalah asisten pintar & Sensei pribadi Anda untuk membantu menguasai Bahasa Jepang secara seru dan efisien!\n\n` +
    `📌 Status Anda:\n` +
    `• Target Level: ${user.jlptLevel}\n` +
    `• Transliterasi Romaji: ${user.showRomaji ? 'Aktif ✅' : 'Non-aktif ❌'}\n` +
    `• AI Engine: ${AIService.isConfigured() ? 'Gemini AI Ready 🟢' : 'API Key Belum Diatur ⚠️'}\n` +
    `• 🔥 Streak Belajar: ${streak.current} hari (Rekor: ${streak.longest} hari)\n\n` +
    `Pilih fitur di bawah untuk memulai pembelajaran:`
  );

  await safeReply(ctx, welcomeText, {
    reply_markup: buildMainMenuKeyboard()
  });

  await safeReply(ctx, "📋 Menu Utama Navigasi:", {
    reply_markup: buildMainInlineMenu(user)
  });
});

// /help - Panduan penggunaan
bot.command('help', async (ctx) => {
  const helpText = (
    `📖 PANDUAN PENGGUNAAN BOT BELAJAR JEPANG AI\n\n` +
    `💬 /sensei - Masuk ke mode Chat Bebas dengan Tanaka Sensei AI.\n` +
    `🔍 /explain <kalimat> - Membedah kosa kata, partikel, dan pola tata bahasa.\n` +
    `🎯 /quiz - Membuka menu kuis interaktif (Hiragana, Katakana, N5-N1, Kuis AI).\n` +
    `⚙️ /settings - Mengatur target level JLPT dan opsi Romaji.\n` +
    `📊 /score - Melihat statistik poin dan progres kuis Anda.\n` +
    `🏆 /leaderboard - Melihat papan peringkat skor tertinggi.\n\n` +
    `💡 Tips: Gunakan keyboard di bagian bawah layar untuk navigasi cepat!`
  );

  await safeReply(ctx, helpText);
});

// /sensei - Masuk ke mode Chat AI Sensei
bot.command('sensei', async (ctx) => {
  db.setMode(ctx.from.id, 'chat_sensei');
  db.recordDailyActivity(ctx.from.id);
  logger.userAction(ctx.from.id, 'SENSEI_MODE');
  await safeReply(
    ctx,
    "💬 [Mode Chat Sensei Aktif]\n\n" +
    "Konnichiwa! Silakan tulis pesan atau tanyakan apa saja dalam Bahasa Jepang/Indonesia kepada Tanaka Sensei.\n" +
    "(Ketik /start atau klik tombol menu untuk kembali ke menu utama)"
  );
});

// /explain - Membedah kalimat Jepang
bot.command('explain', async (ctx) => {
  const text = ctx.match;
  db.recordDailyActivity(ctx.from.id);

  if (!text) {
    db.setMode(ctx.from.id, 'explain');
    await safeReply(
      ctx,
      "🔍 [Mode Bedah Kalimat Aktif]\n\n" +
      "Kirimkan kalimat / kosa kata Bahasa Jepang yang ingin Anda bedah tata bahasanya.\n" +
      "Contoh: きょうは いい てんきですね atau 図書館で本を読みます"
    );
    return;
  }

  const user = db.getUser(ctx.from.id);
  logger.userAction(ctx.from.id, 'EXPLAIN', { text });
  await safeReply(ctx, "⏳ Sedang menganalisis struktur kalimat...");
  const explanation = await AIService.explainJapanese(text, user);
  await safeReply(ctx, explanation);
});

// /quiz - Menu kuis
bot.command('quiz', async (ctx) => {
  db.recordDailyActivity(ctx.from.id);
  await safeReply(ctx, "🎯 Pilih Kategori Kuis Bahasa Jepang:", {
    reply_markup: buildQuizMenuKeyboard()
  });
});

// /settings - Pengaturan profil
bot.command('settings', async (ctx) => {
  const user = db.getUser(ctx.from.id);
  await safeReply(ctx, "⚙️ PENGATURAN PEMBELAJARAN:\nSesuaikan target level JLPT dan opsi Romaji Anda:", {
    reply_markup: buildSettingsKeyboard(user)
  });
});

// /score - Lihat skor
bot.command('score', async (ctx) => {
  const user = db.getUser(ctx.from.id);
  const stats = user.quizStats || { correct: 0, total: 0, score: 0 };
  const winRate = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const streak = user.streak || { current: 0, longest: 0 };
  const rank = db.getUserRank(ctx.from.id);

  const scoreText = (
    `📊 PROFIL & STATISTIK BELAJAR\n\n` +
    `👤 Pengguna: ${ctx.from.first_name || 'Pembelajar'}\n` +
    `🎯 Target Level JLPT: ${user.jlptLevel}\n` +
    `🔤 Tampilan Romaji: ${user.showRomaji ? 'Aktif' : 'Non-aktif'}\n\n` +
    `🏆 Pencapaian Kuis:\n` +
    `• Total Kuis Diikuti: ${stats.total}\n` +
    `• Jawaban Benar: ${stats.correct}\n` +
    `• Tingkat Akurasi: ${winRate}%\n` +
    `• Total Skor: ${stats.score} Poin\n` +
    (rank ? `• 🥇 Peringkat: #${rank}\n` : '') +
    `\n🔥 Streak Belajar:\n` +
    `• Streak Saat Ini: ${streak.current} hari\n` +
    `• Rekor Terpanjang: ${streak.longest} hari`
  );

  await safeReply(ctx, scoreText);
});

// /leaderboard - Papan peringkat
bot.command('leaderboard', async (ctx) => {
  const leaderboard = db.getLeaderboard(10);
  logger.userAction(ctx.from.id, 'LEADERBOARD');

  if (leaderboard.length === 0) {
    await safeReply(ctx, "🏆 Belum ada data peringkat. Kerjakan kuis untuk tampil di papan peringkat!");
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];
  let boardText = `🏆 PAPAN PERINGKAT BELAJAR JEPANG AI\n${'━'.repeat(30)}\n\n`;

  for (const entry of leaderboard) {
    const medal = medals[entry.rank - 1] || `#${entry.rank}`;
    const streakIcon = entry.streak > 0 ? ` 🔥${entry.streak}` : '';
    boardText += (
      `${medal} ${entry.displayName}\n` +
      `   📊 ${entry.score} Poin | ✅ ${entry.accuracy}% | 🎯 ${entry.level}${streakIcon}\n\n`
    );
  }

  // Tampilkan posisi user sendiri jika tidak ada di top 10
  const myRank = db.getUserRank(ctx.from.id);
  if (myRank && myRank > 10) {
    const user = db.getUser(ctx.from.id);
    const stats = user.quizStats || { correct: 0, total: 0, score: 0 };
    boardText += `${'━'.repeat(30)}\n`;
    boardText += `📍 Posisi Anda: #${myRank} (${stats.score} Poin)\n`;
  }

  boardText += `\n💡 Kerjakan lebih banyak kuis untuk naik peringkat!`;

  await safeReply(ctx, boardText);
});

// ==========================================
// 2. HANDLER CALLBACK QUERY (BUTTON INLINE)
// ==========================================

bot.on('callback_query:data', async (ctx) => {
  const data = ctx.callbackQuery.data;
  const userId = ctx.from.id;
  const user = db.getUser(userId);

  // Navigasi Menu
  if (data === 'cmd_chat_sensei') {
    db.setMode(userId, 'chat_sensei');
    db.recordDailyActivity(userId);
    await ctx.answerCallbackQuery();
    await safeReply(
      ctx,
      "💬 [Mode Chat Sensei Aktif]\n\n" +
      "Silakan sapa atau tanyakan sesuatu dalam Bahasa Jepang kepada Tanaka Sensei! 😊"
    );
    return;
  }

  if (data === 'cmd_explain') {
    db.setMode(userId, 'explain');
    db.recordDailyActivity(userId);
    await ctx.answerCallbackQuery();
    await safeReply(
      ctx,
      "🔍 [Mode Bedah Kalimat Aktif]\n\n" +
      "Silakan kirim kalimat Bahasa Jepang yang ingin dianalisis tata bahasanya."
    );
    return;
  }

  if (data === 'cmd_quiz_menu') {
    await ctx.answerCallbackQuery();
    await safeEditMessageText(ctx, "🎯 Pilih Kategori Kuis Bahasa Jepang:", {
      reply_markup: buildQuizMenuKeyboard()
    });
    return;
  }

  if (data === 'cmd_settings') {
    await ctx.answerCallbackQuery();
    await safeEditMessageText(ctx, "⚙️ PENGATURAN PEMBELAJARAN:", {
      reply_markup: buildSettingsKeyboard(user)
    });
    return;
  }

  if (data === 'cmd_help') {
    await ctx.answerCallbackQuery();
    await safeReply(
      ctx,
      `📖 Petunjuk Singkat:\n\n` +
      `• Klik 💬 Chat Sensei untuk latihan percakapan.\n` +
      `• Klik 🔍 Bedah Kalimat untuk menganalisis kalimat.\n` +
      `• Klik 🎯 Kuis JLPT untuk menguji pemahaman Anda.\n` +
      `• Ketik /leaderboard untuk melihat papan peringkat.`
    );
    return;
  }

  if (data === 'back_to_main') {
    await ctx.answerCallbackQuery();
    await safeEditMessageText(
      ctx,
      `🌸 Menu Utama Belajar Jepang AI\nTarget Level: ${user.jlptLevel}`,
      { reply_markup: buildMainInlineMenu(user) }
    );
    return;
  }

  // Setting Level JLPT
  if (data.startsWith('set_level_')) {
    const newLevel = data.replace('set_level_', '');
    const updatedUser = db.setJlptLevel(userId, newLevel);
    logger.userAction(userId, 'SET_LEVEL', { level: newLevel });
    await ctx.answerCallbackQuery({ text: `Target level diubah ke ${newLevel}` });
    await safeEditMessageText(ctx, "⚙️ PENGATURAN PEMBELAJARAN:", {
      reply_markup: buildSettingsKeyboard(updatedUser)
    });
    return;
  }

  // Toggle Romaji
  if (data === 'toggle_romaji') {
    const updatedUser = db.toggleRomaji(userId);
    const statusText = updatedUser.showRomaji ? "Romaji diaktifkan" : "Romaji dinonaktifkan";
    await ctx.answerCallbackQuery({ text: statusText });
    await safeEditMessageText(ctx, "⚙️ PENGATURAN PEMBELAJARAN:", {
      reply_markup: buildSettingsKeyboard(updatedUser)
    });
    return;
  }

  // Reset Chat History
  if (data === 'reset_chat') {
    db.clearChatHistory(userId);
    await ctx.answerCallbackQuery({ text: "Riwayat percakapan Sensei telah dibersihkan!" });
    return;
  }

  // Mulai Kuis
  if (data.startsWith('start_quiz_')) {
    const category = data.replace('start_quiz_', '');
    db.recordDailyActivity(userId);
    logger.userAction(userId, 'QUIZ_START', { category });
    await ctx.answerCallbackQuery();
    await QuizHandler.sendQuiz(ctx, category, user);
    return;
  }

  // Jawaban Kuis (Format: ans_<correctIndex>_<selectedIndex>)
  if (data.startsWith('ans_')) {
    const parts = data.split('_');
    const correctIndex = parts[1];
    const selectedIndex = parts[2];
    await QuizHandler.handleAnswer(ctx, correctIndex, selectedIndex, db);
    return;
  }
});

// ==========================================
// 3. HANDLER PESAN TEKS UTAMA (TEXT MESSAGES)
// ==========================================

bot.on('message:text', async (ctx) => {
  const text = ctx.message.text.trim();
  const userId = ctx.from.id;
  const user = db.getUser(userId);

  // Simpan nama pengguna
  if (ctx.from.first_name) {
    db.setDisplayName(userId, ctx.from.first_name);
  }

  // Handle Tombol Reply Keyboard Bawah
  if (text === '💬 Chat Sensei AI') {
    db.setMode(userId, 'chat_sensei');
    db.recordDailyActivity(userId);
    await safeReply(ctx, "💬 Mode Chat Tanaka Sensei Aktif! Silakan sapa atau tanyakan sesuatu dalam bahasa Jepang.");
    return;
  }

  if (text === '🔍 Bedah Kalimat') {
    db.setMode(userId, 'explain');
    db.recordDailyActivity(userId);
    await safeReply(ctx, "🔍 Mode Bedah Kalimat Aktif! Kirimkan kalimat Jepang yang ingin Anda analisis.");
    return;
  }

  if (text === '🎯 Kuis Interaktif') {
    db.recordDailyActivity(userId);
    await safeReply(ctx, "🎯 Pilih Kategori Kuis Bahasa Jepang:", { reply_markup: buildQuizMenuKeyboard() });
    return;
  }

  if (text === '⚙️ Pengaturan') {
    await safeReply(ctx, "⚙️ PENGATURAN PEMBELAJARAN:", { reply_markup: buildSettingsKeyboard(user) });
    return;
  }

  if (text === '📊 Profil & Skor') {
    const stats = user.quizStats || { correct: 0, total: 0, score: 0 };
    const streak = user.streak || { current: 0, longest: 0 };
    const rank = db.getUserRank(userId);
    await safeReply(
      ctx,
      `📊 PROFIL & SKOR AKUMULASI\n\n` +
      `👤 Nama: ${ctx.from.first_name}\n` +
      `🎯 Level: ${user.jlptLevel}\n` +
      `🏆 Total Skor Kuis: ${stats.score} Poin (${stats.correct}/${stats.total} Benar)\n` +
      (rank ? `🥇 Peringkat: #${rank}\n` : '') +
      `🔥 Streak: ${streak.current} hari (Rekor: ${streak.longest})`
    );
    return;
  }

  if (text === '❓ Bantuan') {
    await safeReply(
      ctx,
      `❓ PANDUAN CEPAT\n\nKetik langsung pesan dalam bahasa Jepang/Indonesia jika Anda berada di mode Chat Sensei.\nKetik /leaderboard untuk papan peringkat.\nKetik /start untuk kembali ke menu awal.`
    );
    return;
  }

  // Route Berdasarkan Mode User saat ini
  if (user.mode === 'chat_sensei') {
    db.recordDailyActivity(userId);
    logger.userAction(userId, 'CHAT_SENSEI', { msgLength: text.length });
    await ctx.replyWithChatAction('typing');
    const responseText = await AIService.chatWithSensei(text, user);
    
    // Simpan ke riwayat chat
    db.addChatHistory(userId, text, responseText);

    await safeReply(ctx, responseText);
    return;
  }

  if (user.mode === 'explain') {
    db.recordDailyActivity(userId);
    logger.userAction(userId, 'EXPLAIN_TEXT', { text });
    await ctx.replyWithChatAction('typing');
    const explanation = await AIService.explainJapanese(text, user);
    await safeReply(ctx, explanation);
    return;
  }

  // Jika di mode menu biasa tetapi mengirim teks → langsung chat sensei
  db.recordDailyActivity(userId);
  await ctx.replyWithChatAction('typing');
  const responseText = await AIService.chatWithSensei(text, user);
  await safeReply(ctx, responseText);
});

// Catch errors
bot.catch((err) => {
  logger.error('BOT', `Unhandled error [update_id: ${err.ctx?.update_id}]`, {
    error: err.error?.message || String(err.error || err)
  });
});

// Launch bot
logger.info('BOT', '🤖 Mengaktifkan Belajar Jepang AI Telegram Bot...');
bot.start({
  onStart: (botInfo) => {
    logger.info('BOT', `✅ Bot berhasil berjalan sebagai @${botInfo.username}`);
  }
});
