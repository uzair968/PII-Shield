import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { DEFAULT_PRESETS } from './presetsSeed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function initDatabase(dbPath = path.join(__dirname, '..', 'data', 'pii-shield.sqlite')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);

  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS audits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_id TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      redaction_mode TEXT NOT NULL,
      typed_labels INTEGER NOT NULL DEFAULT 0,
      policy_name TEXT NOT NULL,
      total_characters INTEGER NOT NULL,
      total_entities INTEGER NOT NULL,
      luhn_blocked_count INTEGER NOT NULL,
      email_count INTEGER NOT NULL,
      phone_count INTEGER NOT NULL,
      ipv4_count INTEGER NOT NULL,
      pan_count INTEGER NOT NULL,
      aadhaar_count INTEGER NOT NULL,
      credit_card_count INTEGER NOT NULL,
      enabled_detectors TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL,
      description TEXT NOT NULL,
      redaction_mode TEXT NOT NULL,
      typed_labels INTEGER NOT NULL DEFAULT 0,
      enabled_detectors TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM presets').get();
  if (countRow.cnt === 0) {
    const insertPreset = db.prepare(`
      INSERT INTO presets (
        name, department, description, redaction_mode, typed_labels,
        enabled_detectors, is_default, created_at
      ) VALUES (
        @name, @department, @description, @redaction_mode, @typed_labels,
        @enabled_detectors, @is_default, @created_at
      )
    `);
    const now = new Date().toISOString();
    const seedMany = db.transaction((presets) => {
      for (const preset of presets) {
        insertPreset.run({
          name: preset.name,
          department: preset.department,
          description: preset.description,
          redaction_mode: preset.redactionMode,
          typed_labels: preset.typedLabels ? 1 : 0,
          enabled_detectors: JSON.stringify(preset.enabledDetectors),
          is_default: preset.isDefault ? 1 : 0,
          created_at: now,
        });
      }
    });
    seedMany(DEFAULT_PRESETS);
  }

  return db;
}
