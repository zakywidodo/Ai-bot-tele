import { InlineKeyboard, Keyboard } from 'grammy';

/**
 * Reply Keyboard Utama (Tombol bawah layar untuk akses cepat)
 */
export function buildMainMenuKeyboard() {
  return new Keyboard()
    .text('💬 Chat Sensei AI').text('🔍 Bedah Kalimat').row()
    .text('🎯 Kuis Interaktif').text('⚙️ Pengaturan').row()
    .text('📊 Profil & Skor').text('❓ Bantuan').row()
    .resized();
}

/**
 * Menu Inline Keyboard Utama (Di dalam pesan /start)
 */
export function buildMainInlineMenu(userProfile) {
  const { jlptLevel, showRomaji } = userProfile;
  return new InlineKeyboard()
    .text('💬 Mulai Chat Sensei AI', 'cmd_chat_sensei').row()
    .text('🔍 Bedah Kalimat / Grammar', 'cmd_explain').row()
    .text('🎯 Kuis JLPT & Kana', 'cmd_quiz_menu').row()
    .text(`⚙️ Level: ${jlptLevel} | Romaji: ${showRomaji ? 'ON ✅' : 'OFF ❌'}`, 'cmd_settings').row()
    .text('❓ Panduan & Cara Pakai', 'cmd_help');
}

/**
 * Menu Inline Pengaturan Level & Romaji
 */
export function buildSettingsKeyboard(userProfile) {
  const { jlptLevel, showRomaji } = userProfile;
  
  const keyboard = new InlineKeyboard();

  // Pilihan Level JLPT
  const levels = ['N5', 'N4', 'N3', 'N2', 'N1'];
  levels.forEach(lvl => {
    const label = lvl === jlptLevel ? `🔹 [${lvl}]` : lvl;
    keyboard.text(label, `set_level_${lvl}`);
  });

  keyboard.row();

  // Toggle Romaji
  keyboard.text(
    `Transliterasi Romaji: ${showRomaji ? 'AKTIF ✅ (Klik utk Matikan)' : 'MATI ❌ (Klik utk Aktifkan)'}`,
    'toggle_romaji'
  ).row();

  // Reset Chat History
  keyboard.text('🗑️ Hapus Riwayat Chat Sensei', 'reset_chat').row();

  // Kembalikan ke Menu Utama
  keyboard.text('🔙 Kembali ke Menu Utama', 'back_to_main');

  return keyboard;
}

/**
 * Menu Inline Pilihan Kuis
 */
export function buildQuizMenuKeyboard() {
  return new InlineKeyboard()
    .text('🟢 Kuis Hiragana & Katakana', 'start_quiz_kana').row()
    .text('🟡 Kuis JLPT N5 (Kanji & Kotoba)', 'start_quiz_N5').row()
    .text('🟠 Kuis JLPT N4 (Grammar & Partikel)', 'start_quiz_N4').row()
    .text('🔴 Kuis JLPT N3-N1 (Tingkat Lanjut)', 'start_quiz_N3').row()
    .text('🤖 Kuis Acak AI (Generasi Realtime)', 'start_quiz_ai').row()
    .text('🔙 Kembali ke Menu Utama', 'back_to_main');
}

/**
 * Keyboard Pilihan Jawaban Kuis (Multiple Choice 4 Opsi)
 */
export function buildQuizOptionsKeyboard(quizId, options) {
  const keyboard = new InlineKeyboard();
  const optionLabels = ['A', 'B', 'C', 'D'];

  options.forEach((optText, index) => {
    const label = `${optionLabels[index]}. ${optText}`;
    // Callback data: answer_<quizId>_<idx>
    keyboard.text(label, `ans_${quizId}_${index}`).row();
  });

  return keyboard;
}
