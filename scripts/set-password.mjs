#!/usr/bin/env node
/**
 * scripts/set-password.mjs
 *
 * Sets or resets a CMS member's password in Cloudflare D1 (local or remote).
 * Uses PBKDF2-SHA256 (100,000 iterations, 16-byte random salt) matching src/index.js.
 *
 * Usage:
 *   node scripts/set-password.mjs [OPTIONS] <email> [password]
 *
 * Options:
 *   --local                 Target local D1 database (default)
 *   --remote                Target remote production D1 database
 *   --confirm-remote        Required safety flag when using --remote
 *   --config <path>         Path to wrangler config (default: wrangler.worker.jsonc)
 *   --help, -h              Show help message
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
let isRemote = false;
let confirmRemote = false;
let configFile = 'wrangler.worker.jsonc';
const positional = [];

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--local') {
    isRemote = false;
  } else if (arg === '--remote') {
    isRemote = true;
  } else if (arg === '--confirm-remote') {
    confirmRemote = true;
  } else if (arg === '--config') {
    configFile = args[++i];
  } else if (arg === '--help' || arg === '-h') {
    console.log(`
TRAI Inc CMS Password Manager

Usage: node scripts/set-password.mjs [OPTIONS] <email> [password]

Options:
  --local                 Target local D1 database (default)
  --remote                Target remote production D1 database
  --confirm-remote        Safety flag required when using --remote
  --config <path>         Wrangler config path (default: wrangler.worker.jsonc)
  --help, -h              Show this help message
`);
    process.exit(0);
  } else if (arg.startsWith('-')) {
    console.error(`Unknown option: ${arg}`);
    process.exit(1);
  } else {
    positional.push(arg);
  }
}

const rawEmail = positional[0];
let password = positional[1];

if (!rawEmail) {
  console.error('Error: <email> argument is required.');
  process.exit(1);
}

const email = rawEmail.toLowerCase().trim();
if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) {
  console.error(`Error: Invalid email format '${email}'.`);
  process.exit(1);
}

if (isRemote && !confirmRemote) {
  console.error('\n[SAFETY ERROR] Targeting remote production D1 requires --confirm-remote.\n');
  process.exit(1);
}

function validatePasswordStrength(pw) {
  if (typeof pw !== 'string' || pw.length < 10 || pw.length > 128) {
    return 'Password must be between 10 and 128 characters long.';
  }
  if (!/[A-Za-z]/.test(pw) || !/[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?~`]/.test(pw)) {
    return 'Password must include at least one letter and one number or symbol.';
  }
  return null;
}

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true
    });
    rl.stdoutMuted = true;
    rl._writeToOutput = function _writeToOutput(stringToWrite) {
      if (rl.stdoutMuted) {
        rl.output.write('*');
      } else {
        rl.output.write(stringToWrite);
      }
    };
    rl.question(question, (answer) => {
      rl.history = rl.history.slice(1);
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

if (!password) {
  password = await promptHidden(`Enter new password for ${email}: `);
  const confirm = await promptHidden('Confirm new password: ');
  if (password !== confirm) {
    console.error('Error: Passwords do not match.');
    process.exit(1);
  }
}

const strengthError = validatePasswordStrength(password);
if (strengthError) {
  console.error(`Error: ${strengthError}`);
  process.exit(1);
}

function sqlEscape(val) {
  return `'${String(val).replace(/'/g, "''")}'`;
}

// Hash password using PBKDF2-SHA256 (100,000 iterations)
const salt = crypto.randomBytes(16);
const derivedKey = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
const passwordHash = `pbkdf2_sha256$100000$${salt.toString('base64')}$${derivedKey.toString('base64')}`;

// Check that member exists first
const checkSql = `SELECT email, role, active FROM cms_members WHERE email = ${sqlEscape(email)} LIMIT 1;`;
const checkOut = execFileSync('npx', [
  'wrangler', 'd1', 'execute', 'traiinc-cms',
  '--config', configFile,
  isRemote ? '--remote' : '--local',
  '--command', checkSql,
  '--json'
], { cwd: rootDir, encoding: 'utf8', stdio: ['inherit', 'pipe', 'pipe'] });

const parsedCheck = JSON.parse(checkOut);
const memberRow = parsedCheck?.[0]?.results?.[0];
if (!memberRow) {
  console.error(`Error: No member found in cms_members with email '${email}'. Provision the member first.`);
  process.exit(1);
}

const tmpDir = path.join(rootDir, '.wrangler', 'tmp');
fs.mkdirSync(tmpDir, { recursive: true });
const sqlFile = path.join(tmpDir, `setpw-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.sql`);

const updateSql = [
  `UPDATE cms_members SET password_hash = ${sqlEscape(passwordHash)}, password_updated_at = datetime('now'), updated_at = datetime('now') WHERE email = ${sqlEscape(email)};`,
  `DELETE FROM cms_sessions WHERE email = ${sqlEscape(email)};`,
  `DELETE FROM cms_login_attempts WHERE attempt_key = ${sqlEscape(`email:${email}`)};`
].join('\n');

fs.writeFileSync(sqlFile, updateSql, { encoding: 'utf8', mode: 0o600 });

try {
  execFileSync('npx', [
    'wrangler', 'd1', 'execute', 'traiinc-cms',
    '--config', configFile,
    isRemote ? '--remote' : '--local',
    '--file', sqlFile,
    '-y'
  ], { cwd: rootDir, encoding: 'utf8', stdio: ['inherit', 'pipe', 'pipe'] });
} finally {
  if (fs.existsSync(sqlFile)) fs.unlinkSync(sqlFile);
}

console.log(`SUCCESS: Updated password for '${email}' (${memberRow.role}) in ${isRemote ? 'REMOTE' : 'LOCAL'} D1 and revoked existing sessions.`);
