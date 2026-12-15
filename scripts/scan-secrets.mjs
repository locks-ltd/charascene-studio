import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Scan the files that can be committed, including new untracked source files.
// Avoid dependencies, local .env files and old .git objects in this tree scan.
// Full history scanning is a separate, documented command.
const directory = await mkdtemp(path.join(tmpdir(), 'public-source-scan-'));
try {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const file of new Set(files)) {
    const target = path.join(directory, file);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(file, target);
  }
  const result = spawnSync('gitleaks', [
    'dir', '--redact', '--no-banner', '--max-archive-depth', '2',
    '--config', path.resolve('.gitleaks.toml'), directory,
  ], { stdio: 'inherit' });
  if (result.error) {
    console.error('Gitleaks is required. Install it and ensure it is available on PATH.');
    process.exitCode = 1;
  } else {
    process.exitCode = result.status ?? 1;
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}
