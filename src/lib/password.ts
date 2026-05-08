import crypto from 'crypto';

/**
 * Перевірка, чи пароль відповідає Werkzeug-хешу (Flask)
 */
export function verifyPassword(password: string, passwordHash: string): boolean {
  try {
    if (!passwordHash || !passwordHash.includes('$')) {
      return false;
    }

    const parts = passwordHash.split('$');
    if (parts.length !== 3) {
      return false;
    }

    const [methodPart, salt, hash] = parts;

    // 1. Перевірка для PBKDF2:SHA256
    if (methodPart.startsWith('pbkdf2:sha256')) {
      let iterations = 600000; // значення за замовчуванням у нових версіях Werkzeug
      const methodSubParts = methodPart.split(':');
      if (methodSubParts.length === 3) {
        iterations = parseInt(methodSubParts[2], 10);
      }

      const derived = crypto.pbkdf2Sync(
        password,
        salt,
        iterations,
        32, // стандартна довжина ключа у Werkzeug для sha256 (32 байти)
        'sha256'
      );
      return derived.toString('hex') === hash;
    }

    // 2. Перевірка для SCRYPT
    if (methodPart.startsWith('scrypt')) {
      const methodSubParts = methodPart.split(':');
      const n = methodSubParts[1] ? parseInt(methodSubParts[1], 10) : 16384;
      const r = methodSubParts[2] ? parseInt(methodSubParts[2], 10) : 8;
      const p = methodSubParts[3] ? parseInt(methodSubParts[3], 10) : 1;

      const derived = crypto.scryptSync(
        password,
        salt,
        64, // довжина ключа у Werkzeug за замовчуванням для scrypt (64 байти)
        { N: n, r: r, p: p, maxmem: 134217728 } // Збільшуємо ліміт пам'яті до 128MB
      );
      return derived.toString('hex') === hash;
    }

    return false;
  } catch (error) {
    console.error('Помилка при перевірці паролю:', error);
    return false;
  }
}

/**
 * Генерація паролю у форматі Werkzeug (scrypt) для зворотної сумісності з Flask
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(8).toString('hex'); // 16 символів в hex
  const n = 16384;
  const r = 8;
  const p = 1;
  const keyLen = 64;

  const derived = crypto.scryptSync(
    password,
    salt,
    keyLen,
    { N: n, r: r, p: p }
  );

  const hash = derived.toString('hex');
  return `scrypt:${n}:${r}:${p}$${salt}$${hash}`;
}
