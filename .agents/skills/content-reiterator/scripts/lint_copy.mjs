#!/usr/bin/env node
/**
 * SorakIN. Deterministic Anti-AI-Slop & Format Linter
 * Usage: node lint_copy.mjs <path-to-json-or-txt>
 * Exit 0 if PASS, exit 2 if any hard auto-fail violation is found.
 */
import fs from 'node:fs';

const BANNED_CLICHES = [
  'izin berbagi',
  'izin sharing',
  'alat bantu sederhana',
  'alat bantu kecil',
  'semoga bermanfaat',
  'barangkali besok',
  'barangkali terpakai',
  'di sorakin. kami',
  'kami merapikan alat',
  'meringankan persiapan',
  'semuanya langsung jalan di browser',
  'selamat pagi bapak/ibu guru hebat',
  'halo rekan-rekan guru hebat',
  'dalam era digital',
  'di era kurikulum merdeka ini'
];

const target = process.argv[2];
if (!target || !fs.existsSync(target)) {
  console.error('Usage: node lint_copy.mjs <file.txt|file.json>');
  process.exit(1);
}

const raw = fs.readFileSync(target, 'utf8');
let mainCopy = raw;
let firstComment = '';
if (target.endsWith('.json')) {
  const parsed = JSON.parse(raw);
  mainCopy = String(parsed.main_copy || '');
  firstComment = String(parsed.first_comment || '');
}

const issues = [];
const warnings = [];
const lower = mainCopy.toLowerCase();

for (const phrase of BANNED_CLICHES) {
  if (lower.includes(phrase)) {
    issues.push(`BANNED_AI_CLICHE: "${phrase}"`);
  }
}

if (/https?:\/\/|pages\.dev|wa\.me|bit\.ly/i.test(mainCopy)) {
  issues.push('URL_LEAK_IN_MAIN_COPY: URLs must ONLY live in First Comment / Bio, never main_copy');
}

const lines = mainCopy.split(/\r?\n/);
for (let i = 0; i < lines.length; i++) {
  const trimmed = lines[i].trim();
  if (!trimmed) continue;
  const cleaned = trimmed.replace(/^[-•*0-9.)\s"“'‘]+/, '');
  if (cleaned && /^[a-z]/.test(cleaned) && !cleaned.startsWith('#') && !cleaned.startsWith('@')) {
    issues.push(`LOWERCASE_START (line ${i + 1}): "${trimmed.slice(0, 60)}"`);
  }
  if (trimmed.length > 260) {
    warnings.push(`WALL_OF_TEXT (line ${i + 1}, ${trimmed.length} chars): split into punchier 1-2 sentence mobile lines`);
  }
}

const wordCount = mainCopy.trim().split(/\s+/).filter(Boolean).length;
if (wordCount > 175) {
  warnings.push(`TOO_LONG (${wordCount} words): compress ruthlessly below 150 words for mobile scroll retention`);
}

if (firstComment && !/utm_source=/.test(firstComment)) {
  warnings.push('MISSING_UTM_IN_FIRST_COMMENT: add utm_source/utm_medium/utm_campaign to tracking link');
}

const report = {
  pass: issues.length === 0,
  wordCount,
  issues,
  warnings
};
console.log(JSON.stringify(report, null, 2));
process.exit(issues.length === 0 ? 0 : 2);
