import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'users.json');

// Pastikan folder data ada
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Inisialisasi file JSON jika belum ada
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({}, null, 2), 'utf-8');
}

/**
 * Mendapatkan tanggal hari ini dalam format YYYY-MM-DD (WIB / UTC+7)
 */
function getTodayDateString() {
  const now = new Date();
  // Sesuaikan ke WIB (UTC+7)
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

/**
 * Menghitung selisih hari antara dua tanggal string YYYY-MM-DD
 */
function daysBetween(dateStr1, dateStr2) {
  const d1 = new Date(dateStr1);
  const d2 = new Date(dateStr2);
  return Math.round(Math.abs((d2 - d1) / (1000 * 60 * 60 * 24)));
}

class DbService {
  constructor() {
    this.cache = this.loadData();
  }

  loadData() {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      console.error('Gagal membaca data user:', error);
      return {};
    }
  }

  saveData() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.cache, null, 2), 'utf-8');
    } catch (error) {
      console.error('Gagal menyimpan data user:', error);
    }
  }

  getUser(userId) {
    const id = String(userId);
    if (!this.cache[id]) {
      this.cache[id] = {
        userId: id,
        displayName: '',
        jlptLevel: 'N5',
        showRomaji: true,
        mode: 'menu',
        quizStats: { correct: 0, total: 0, score: 0 },
        activeQuiz: null,
        chatHistory: [],
        // v1.2 Streak
        streak: {
          current: 0,
          longest: 0,
          lastActiveDate: null
        },
        createdAt: new Date().toISOString()
      };
      this.saveData();
    }

    // Migrasi data lama jika belum punya field streak
    const user = this.cache[id];
    if (!user.streak) {
      user.streak = { current: 0, longest: 0, lastActiveDate: null };
      this.saveData();
    }
    if (!user.displayName) {
      user.displayName = '';
    }

    return user;
  }

  updateUser(userId, updates) {
    const user = this.getUser(userId);
    Object.assign(user, updates);
    this.cache[String(userId)] = user;
    this.saveData();
    return user;
  }

  setMode(userId, mode) {
    return this.updateUser(userId, { mode });
  }

  setJlptLevel(userId, level) {
    return this.updateUser(userId, { jlptLevel: level });
  }

  setDisplayName(userId, name) {
    return this.updateUser(userId, { displayName: name });
  }

  toggleRomaji(userId) {
    const user = this.getUser(userId);
    const newValue = !user.showRomaji;
    return this.updateUser(userId, { showRomaji: newValue });
  }

  addChatHistory(userId, userText, modelResponseText) {
    const user = this.getUser(userId);
    const history = user.chatHistory || [];
    
    history.push({ role: 'user', content: userText });
    history.push({ role: 'model', content: modelResponseText });

    // Batasi maksimum 10 pesan terakhir agar context window efisien
    const trimmedHistory = history.slice(-10);
    this.updateUser(userId, { chatHistory: trimmedHistory });
  }

  clearChatHistory(userId) {
    return this.updateUser(userId, { chatHistory: [] });
  }

  recordQuizResult(userId, isCorrect) {
    const user = this.getUser(userId);
    const stats = user.quizStats || { correct: 0, total: 0, score: 0 };
    
    stats.total += 1;
    if (isCorrect) {
      stats.correct += 1;
      stats.score += 10;
    }

    return this.updateUser(userId, { quizStats: stats, activeQuiz: null });
  }

  // ==========================================
  // v1.2 — STREAK (Kebiasaan Harian)
  // ==========================================

  /**
   * Mencatat aktivitas hari ini dan memperbarui streak
   * Dipanggil setiap kali user melakukan aktivitas (chat, quiz, explain)
   */
  recordDailyActivity(userId) {
    const user = this.getUser(userId);
    const today = getTodayDateString();
    const streak = user.streak || { current: 0, longest: 0, lastActiveDate: null };

    if (streak.lastActiveDate === today) {
      // Sudah aktif hari ini, tidak perlu update
      return user;
    }

    if (streak.lastActiveDate) {
      const diff = daysBetween(streak.lastActiveDate, today);
      if (diff === 1) {
        // Hari berturut-turut! Streak berlanjut
        streak.current += 1;
      } else if (diff > 1) {
        // Streak putus, reset ke 1
        streak.current = 1;
      }
    } else {
      // Pertama kali aktif
      streak.current = 1;
    }

    // Perbarui rekor terpanjang
    if (streak.current > streak.longest) {
      streak.longest = streak.current;
    }

    streak.lastActiveDate = today;
    return this.updateUser(userId, { streak });
  }

  // ==========================================
  // v1.2 — LEADERBOARD (Peringkat)
  // ==========================================

  /**
   * Mendapatkan daftar leaderboard berdasarkan skor kuis (top N)
   */
  getLeaderboard(topN = 10) {
    const users = Object.values(this.cache);
    
    return users
      .filter(u => u.quizStats && u.quizStats.score > 0)
      .sort((a, b) => {
        // Prioritas: skor tertinggi, lalu akurasi tertinggi
        if (b.quizStats.score !== a.quizStats.score) {
          return b.quizStats.score - a.quizStats.score;
        }
        const accA = a.quizStats.total > 0 ? a.quizStats.correct / a.quizStats.total : 0;
        const accB = b.quizStats.total > 0 ? b.quizStats.correct / b.quizStats.total : 0;
        return accB - accA;
      })
      .slice(0, topN)
      .map((u, index) => ({
        rank: index + 1,
        userId: u.userId,
        displayName: u.displayName || `User ${u.userId.slice(-4)}`,
        score: u.quizStats.score,
        correct: u.quizStats.correct,
        total: u.quizStats.total,
        accuracy: u.quizStats.total > 0 ? Math.round((u.quizStats.correct / u.quizStats.total) * 100) : 0,
        streak: u.streak?.current || 0,
        level: u.jlptLevel || 'N5'
      }));
  }

  /**
   * Mendapatkan peringkat user tertentu
   */
  getUserRank(userId) {
    const users = Object.values(this.cache)
      .filter(u => u.quizStats && u.quizStats.score > 0)
      .sort((a, b) => b.quizStats.score - a.quizStats.score);

    const idx = users.findIndex(u => String(u.userId) === String(userId));
    return idx >= 0 ? idx + 1 : null;
  }
}

export const db = new DbService();
