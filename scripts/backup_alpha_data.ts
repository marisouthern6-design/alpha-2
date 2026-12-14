import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(ROOT_DIR, '.data');
const BACKUP_DIR = path.resolve(ROOT_DIR, '.backups');

interface AlphaBackupBundle {
  schemaVersion: number;
  createdAt: string;
  sourceDataDir: string;
  includesSecrets: boolean;
  files: {
    online_state?: unknown;
    online_players?: Record<string, unknown>;
    online_secrets?: Record<string, unknown>;
  };
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    if (!raw.trim()) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function createBackup(includeSecrets: boolean): Promise<string> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(BACKUP_DIR, { recursive: true });

  const onlineState = await readJsonSafe<unknown>(path.join(DATA_DIR, 'online_state.json'));
  const onlinePlayers = await readJsonSafe<Record<string, unknown>>(
    path.join(DATA_DIR, 'online_players.json')
  );
  const onlineSecrets = includeSecrets
    ? await readJsonSafe<Record<string, unknown>>(path.join(DATA_DIR, 'online_secrets.json'))
    : null;

  const bundle: AlphaBackupBundle = {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    sourceDataDir: '.data',
    includesSecrets: Boolean(includeSecrets && onlineSecrets),
    files: {
      ...(onlineState ? { online_state: onlineState } : {}),
      ...(onlinePlayers ? { online_players: onlinePlayers } : {}),
      ...(onlineSecrets ? { online_secrets: onlineSecrets } : {}),
    },
  };

  const stamp = bundle.createdAt.replace(/[:.]/g, '-');
  const outPath = path.join(BACKUP_DIR, `alpha-backup-${stamp}.json`);
  await fs.writeFile(outPath, JSON.stringify(bundle, null, 2), 'utf8');
  return outPath;
}

async function verifyRestore(backupFile: string): Promise<{
  restoredFiles: string[];
  playerCount: number;
  clubCount: number;
  matchesLogged: number;
}> {
  const raw = await fs.readFile(backupFile, 'utf8');
  const bundle = JSON.parse(raw) as AlphaBackupBundle;
  if (!bundle || typeof bundle.schemaVersion !== 'number' || !bundle.files) {
    throw new Error(`Invalid backup bundle format in ${backupFile}`);
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duelist-restore-check-'));
  try {
    const restoredFiles: string[] = [];
    if (bundle.files.online_state !== undefined) {
      const p = path.join(tempDir, 'online_state.json');
      await fs.writeFile(p, JSON.stringify(bundle.files.online_state, null, 2), 'utf8');
      restoredFiles.push('online_state.json');
    }
    if (bundle.files.online_players !== undefined) {
      const p = path.join(tempDir, 'online_players.json');
      await fs.writeFile(p, JSON.stringify(bundle.files.online_players, null, 2), 'utf8');
      restoredFiles.push('online_players.json');
    }
    if (bundle.files.online_secrets !== undefined) {
      const p = path.join(tempDir, 'online_secrets.json');
      await fs.writeFile(p, JSON.stringify(bundle.files.online_secrets, null, 2), 'utf8');
      restoredFiles.push('online_secrets.json');
    }

    const verifiedState = await readJsonSafe<{ clubs?: unknown[]; leaderboard?: unknown[] }>(
      path.join(tempDir, 'online_state.json')
    );
    const verifiedPlayers = await readJsonSafe<Record<string, { matchHistory?: unknown[] }>>(
      path.join(tempDir, 'online_players.json')
    );

    const playerValues = verifiedPlayers ? Object.values(verifiedPlayers) : [];
    const matchesLogged = playerValues.reduce(
      (sum, rec) => sum + (Array.isArray(rec.matchHistory) ? rec.matchHistory.length : 0),
      0
    );

    return {
      restoredFiles,
      playerCount: playerValues.length,
      clubCount: Array.isArray(verifiedState?.clubs) ? verifiedState.clubs.length : 0,
      matchesLogged,
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

async function listBackups(): Promise<string[]> {
  try {
    const entries = await fs.readdir(BACKUP_DIR);
    return entries.filter((f) => f.endsWith('.json')).sort().reverse();
  } catch {
    return [];
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const includeSecrets = args.has('--include-secrets');

  if (args.has('--list')) {
    const files = await listBackups();
    console.log(JSON.stringify({ backupDir: '.backups', backups: files }, null, 2));
    return;
  }

  let backupFile: string | null = null;
  if (args.has('--backup') || args.size === 0) {
    backupFile = await createBackup(includeSecrets);
    console.log(`Created backup snapshot: ${path.relative(ROOT_DIR, backupFile)}`);
  }

  if (args.has('--verify-restore')) {
    if (!backupFile) {
      const existing = await listBackups();
      if (existing.length === 0) {
        throw new Error('No backups found in .backups/ to verify restore.');
      }
      backupFile = path.join(BACKUP_DIR, existing[0]);
    }
    const summary = await verifyRestore(backupFile);
    console.log('Restore verification passed:', JSON.stringify(summary));
  }
}

main().catch((err) => {
  console.error('Backup/Restore failed:', err);
  process.exit(1);
});
