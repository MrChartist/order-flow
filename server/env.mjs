/** Loads `.env` (if there is one) before anything reads process.env. Real environment variables win over the file. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env');
try { process.loadEnvFile(FILE); } catch { /* no .env: the environment stands as it is */ }
