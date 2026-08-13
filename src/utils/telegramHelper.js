/**
 * Membersihkan tanda baca bintang (*) dan mengubah format header/bullet ke HTML Telegram yang rapi
 */
export function cleanTextAndFormat(text) {
  if (!text) return '';
  
  let cleaned = text;
  // 1. Ubah **Teks** menjadi <b>Teks</b>
  cleaned = cleaned.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
  
  // 2. Ubah bullet points bintang (* Teks) menjadi bullet dot (• Teks)
  cleaned = cleaned.replace(/^\s*\*\s+/gm, '• ');
  cleaned = cleaned.replace(/\n\s*\*\s+/g, '\n• ');
  
  // 3. Hapus sisa-sisa tanda bintang (*) yang tersisa
  cleaned = cleaned.replace(/\*/g, '');

  return cleaned;
}

/**
 * Helper untuk mengirim pesan ke Telegram dengan format bersih (bebas dari tanda bintang)
 */
export async function safeReply(ctx, text, extra = {}) {
  const formattedText = cleanTextAndFormat(text);
  try {
    return await ctx.reply(formattedText, { parse_mode: 'HTML', ...extra });
  } catch (err) {
    try {
      // Jika HTML parse gagal, kirim teks yang sudah dibersihkan dari bintang tanpa parse_mode
      const plainText = text.replace(/\*/g, '');
      const { parse_mode, ...safeExtra } = extra;
      return await ctx.reply(plainText, safeExtra);
    } catch (err2) {
      console.warn("⚠️ Telegram reply error:", err2.message);
      const { parse_mode, ...safeExtra } = extra;
      return await ctx.reply(text.replace(/\*/g, ''), safeExtra);
    }
  }
}

/**
 * Helper untuk mengedit pesan Telegram dengan format bersih (bebas dari tanda bintang)
 */
export async function safeEditMessageText(ctx, text, extra = {}) {
  const formattedText = cleanTextAndFormat(text);
  try {
    return await ctx.editMessageText(formattedText, { parse_mode: 'HTML', ...extra });
  } catch (err) {
    try {
      const plainText = text.replace(/\*/g, '');
      const { parse_mode, ...safeExtra } = extra;
      return await ctx.editMessageText(plainText, safeExtra);
    } catch (err2) {
      console.warn("⚠️ Telegram edit error:", err2.message);
      const { parse_mode, ...safeExtra } = extra;
      return await ctx.editMessageText(text.replace(/\*/g, ''), safeExtra);
    }
  }
}
