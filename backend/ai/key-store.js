import { existsSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { UserError } from '../errors.js';
export function createKeyStore(directory, safeStorage) {
  const path = join(directory, 'openai-key.bin');
  function available() {
    if (!safeStorage.isEncryptionAvailable())
      throw new UserError(
        'Võtme krüpteerimine pole selles OS-i kasutajakontos saadaval. Võtit ei salvestatud.',
      );
  }
  function load() {
    available();
    if (!existsSync(path)) throw new UserError('Salvestage kõigepealt OpenAI võti.');
    try {
      return safeStorage.decryptString(readFileSync(path));
    } catch {
      throw new UserError(
        'Võtit ei õnnestunud dekrüpteerida. Salvestage see praeguses OS-i kasutajakontos uuesti.',
      );
    }
  }
  return {
    load,
    info() {
      if (!existsSync(path)) return { hasKey: false, last4: '' };
      try {
        const key = load();
        return { hasKey: true, last4: key.slice(-4) };
      } catch (error) {
        return { hasKey: true, last4: '', storageError: error.message };
      }
    },
    save(key) {
      available();
      if (typeof key !== 'string' || !/^[\x21-\x7e]{20,512}$/.test(key))
        throw new UserError('Sisestage API võti tühikuteta (20–512 märki).');
      try {
        writeFileSync(path + '.tmp', safeStorage.encryptString(key), { mode: 0o600 });
        renameSync(path + '.tmp', path);
      } catch {
        throw new UserError('Krüpteeritud võtit ei õnnestunud salvestada.');
      }
      return this.info();
    },
    remove() {
      try {
        rmSync(path, { force: true });
        rmSync(path + '.tmp', { force: true });
      } catch {
        throw new UserError('Võtmefaili ei õnnestunud kustutada.');
      }
      return { hasKey: false, last4: '' };
    },
  };
}
