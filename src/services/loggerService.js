import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOG_FILE = path.join(DATA_DIR, 'bot.log');

// Pastikan folder data ada
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
const CURRENT_LEVEL = LOG_LEVELS.INFO;

function formatTimestamp() {
  return new Date().toISOString();
}

function writeLog(level, category, message, meta = null) {
  if (LOG_LEVELS[level] < CURRENT_LEVEL) return;

  const entry = {
    ts: formatTimestamp(),
    level,
    cat: category,
    msg: message,
    ...(meta ? { meta } : {})
  };

  const line = JSON.stringify(entry);

  // Tulis ke console
  if (level === 'ERROR') {
    console.error(`[${level}] [${category}] ${message}`);
  } else if (level === 'WARN') {
    console.warn(`[${level}] [${category}] ${message}`);
  } else {
    console.log(`[${level}] [${category}] ${message}`);
  }

  // Tulis ke file log
  try {
    fs.appendFileSync(LOG_FILE, line + '\n', 'utf-8');
  } catch (err) {
    console.error('Gagal menulis ke log file:', err.message);
  }
}

// Rotasi log otomatis jika ukuran > 5MB
function rotateLogIfNeeded() {
  try {
    if (!fs.existsSync(LOG_FILE)) return;
    const stats = fs.statSync(LOG_FILE);
    if (stats.size > 5 * 1024 * 1024) {
      const backupName = LOG_FILE.replace('.log', `_${Date.now()}.log`);
      fs.renameSync(LOG_FILE, backupName);
      writeLog('INFO', 'LOGGER', `Log dirotasi ke ${path.basename(backupName)}`);
    }
  } catch (err) {
    console.error('Gagal merotasi log:', err.message);
  }
}

// Rotasi saat startup
rotateLogIfNeeded();

export const logger = {
  info: (category, message, meta) => writeLog('INFO', category, message, meta),
  warn: (category, message, meta) => writeLog('WARN', category, message, meta),
  error: (category, message, meta) => writeLog('ERROR', category, message, meta),
  debug: (category, message, meta) => writeLog('DEBUG', category, message, meta),

  // Log khusus API call untuk monitoring biaya
  apiCall: (model, durationMs, success, errorMsg = null) => {
    writeLog('INFO', 'GEMINI_API', `Model: ${model} | ${durationMs}ms | ${success ? 'OK' : 'FAIL'}`, {
      model,
      durationMs,
      success,
      ...(errorMsg ? { error: errorMsg } : {})
    });
  },

  // Log khusus aktivitas pengguna
  userAction: (userId, action, detail = null) => {
    writeLog('INFO', 'USER', `[${userId}] ${action}`, detail);
  }
};
