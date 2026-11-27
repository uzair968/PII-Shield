import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { createAuditSchema, createPresetSchema } from './validation.js';

function mapAuditRow(row) {
  return {
    id: row.id,
    certificateId: row.certificate_id,
    createdAt: row.created_at,
    fileName: row.file_name,
    fileType: row.file_type,
    redactionMode: row.redaction_mode,
    typedLabels: Boolean(row.typed_labels),
    policyName: row.policy_name,
    totalCharacters: row.total_characters,
    totalEntities: row.total_entities,
    luhnBlockedCount: row.luhn_blocked_count,
    entityCounts: {
      email: row.email_count,
      phone: row.phone_count,
      ipv4: row.ipv4_count,
      pan: row.pan_count,
      aadhaar: row.aadhaar_count,
      creditCard: row.credit_card_count,
    },
    enabledDetectors: JSON.parse(row.enabled_detectors),
  };
}

function mapPresetRow(row) {
  return {
    id: row.id,
    name: row.name,
    department: row.department,
    description: row.description,
    redactionMode: row.redaction_mode,
    typedLabels: Boolean(row.typed_labels),
    enabledDetectors: JSON.parse(row.enabled_detectors),
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at,
  };
}

function escapeCsvCell(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildAuditSummary(audits) {
  const categoryTotals = {
    email: 0,
    phone: 0,
    ipv4: 0,
    pan: 0,
    aadhaar: 0,
    creditCard: 0,
  };
  let totalEntitiesRedacted = 0;
  let totalLuhnBlocked = 0;

  for (const a of audits) {
    totalEntitiesRedacted += a.totalEntities;
    totalLuhnBlocked += a.luhnBlockedCount;
    categoryTotals.email += a.entityCounts.email;
    categoryTotals.phone += a.entityCounts.phone;
    categoryTotals.ipv4 += a.entityCounts.ipv4;
    categoryTotals.pan += a.entityCounts.pan;
    categoryTotals.aadhaar += a.entityCounts.aadhaar;
    categoryTotals.creditCard += a.entityCounts.creditCard;
  }

  return {
    totalRuns: audits.length,
    totalEntitiesRedacted,
    totalLuhnBlocked,
    categoryTotals,
  };
}

function generateCertificateId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CERT-${datePart}-${randPart}`;
}

export function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '64kb' }));

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({
        error: 'INVALID_JSON',
        message: 'Malformed JSON request payload.',
      });
    }
    return next(err);
  });

  app.get('/api/health', (_req, res) => {
    try {
      const row = db.prepare('SELECT 1 AS ok').get();
      return res.json({
        status: 'ok',
        database: row?.ok === 1 ? 'connected' : 'error',
        driver: 'better-sqlite3',
        zeroPiiPolicy: true,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        database: 'disconnected',
        message: error.message,
      });
    }
  });

  app.get('/api/audits', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const mode = typeof req.query.mode === 'string' ? req.query.mode.trim() : '';

    const rows = db.prepare('SELECT * FROM audits ORDER BY id DESC').all();
    let audits = rows.map(mapAuditRow);

    if (mode && ['full', 'partial', 'pseudonym'].includes(mode)) {
      audits = audits.filter((a) => a.redactionMode === mode);
    }

    if (search) {
      audits = audits.filter(
        (a) =>
          a.fileName.toLowerCase().includes(search) ||
          a.policyName.toLowerCase().includes(search) ||
          a.certificateId.toLowerCase().includes(search)
      );
    }

    const allAudits = rows.map(mapAuditRow);
    return res.json({
      audits,
      summary: buildAuditSummary(allAudits),
    });
  });

  app.post('/api/audits', (req, res) => {
    const parsed = createAuditSchema.safeParse(req.body);
    if (!parsed.success) {
      const hasUnrecognizedKeys = parsed.error.issues.some(
        (issue) => issue.code === 'unrecognized_keys'
      );
      return res.status(400).json({
        error: hasUnrecognizedKeys ? 'ZERO_PII_POLICY_VIOLATION' : 'VALIDATION_ERROR',
        message: hasUnrecognizedKeys
          ? 'Unexpected fields rejected. Only anonymized metadata may be logged; raw PII or document text is strictly prohibited.'
          : 'Invalid anonymized audit metadata payload.',
        details: parsed.error.flatten(),
      });
    }

    const data = parsed.data;
    const createdAt = new Date().toISOString();
    const certificateId = generateCertificateId();

    const stmt = db.prepare(`
      INSERT INTO audits (
        certificate_id, created_at, file_name, file_type, redaction_mode,
        typed_labels, policy_name, total_characters, total_entities,
        luhn_blocked_count, email_count, phone_count, ipv4_count,
        pan_count, aadhaar_count, credit_card_count, enabled_detectors
      ) VALUES (
        @certificate_id, @created_at, @file_name, @file_type, @redaction_mode,
        @typed_labels, @policy_name, @total_characters, @total_entities,
        @luhn_blocked_count, @email_count, @phone_count, @ipv4_count,
        @pan_count, @aadhaar_count, @credit_card_count, @enabled_detectors
      )
    `);

    const info = stmt.run({
      certificate_id: certificateId,
      created_at: createdAt,
      file_name: data.fileName,
      file_type: data.fileType,
      redaction_mode: data.redactionMode,
      typed_labels: data.typedLabels ? 1 : 0,
      policy_name: data.policyName,
      total_characters: data.totalCharacters,
      total_entities: data.totalEntities,
      luhn_blocked_count: data.luhnBlockedCount,
      email_count: data.entityCounts.email,
      phone_count: data.entityCounts.phone,
      ipv4_count: data.entityCounts.ipv4,
      pan_count: data.entityCounts.pan,
      aadhaar_count: data.entityCounts.aadhaar,
      credit_card_count: data.entityCounts.creditCard,
      enabled_detectors: JSON.stringify(data.enabledDetectors),
    });

    const createdRow = db.prepare('SELECT * FROM audits WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({
      audit: mapAuditRow(createdRow),
      zeroRawPiiStored: true,
    });
  });

  app.get('/api/audits/export', (req, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const idParam = req.query.id ? Number(req.query.id) : null;

    let rows;
    if (idParam !== null) {
      if (!Number.isInteger(idParam) || idParam <= 0) {
        return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid audit ID.' });
      }
      const row = db.prepare('SELECT * FROM audits WHERE id = ?').get(idParam);
      if (!row) {
        return res.status(404).json({ error: 'NOT_FOUND', message: 'Audit record not found.' });
      }
      rows = [row];
    } else {
      rows = db.prepare('SELECT * FROM audits ORDER BY id DESC').all();
    }

    const audits = rows.map(mapAuditRow);

    if (format === 'csv') {
      const headers = [
        'CertificateID',
        'TimestampUTC',
        'FileName',
        'FileType',
        'PolicyName',
        'RedactionMode',
        'TypedLabels',
        'TotalCharacters',
        'TotalEntitiesRedacted',
        'LuhnFalsePositivesBlocked',
        'EmailCount',
        'PhoneCount',
        'IPv4Count',
        'PANCount',
        'AadhaarCount',
        'CreditCardCount',
        'EnabledDetectors',
        'ZeroPiiAttestation',
      ];
      const csvLines = [headers.join(',')];
      for (const a of audits) {
        csvLines.push(
          [
            a.certificateId,
            a.createdAt,
            a.fileName,
            a.fileType,
            a.policyName,
            a.redactionMode,
            a.typedLabels,
            a.totalCharacters,
            a.totalEntities,
            a.luhnBlockedCount,
            a.entityCounts.email,
            a.entityCounts.phone,
            a.entityCounts.ipv4,
            a.entityCounts.pan,
            a.entityCounts.aadhaar,
            a.entityCounts.creditCard,
            a.enabledDetectors.join('|'),
            'CLIENT_SIDE_ONLY_ZERO_RAW_PII_TRANSMITTED',
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      }

      const filename =
        idParam !== null
          ? `pii-shield-certificate-${audits[0].certificateId}.csv`
          : 'pii-shield-compliance-ledger.csv';
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(csvLines.join('\n'));
    }

    const payload = {
      portal: 'PII Shield — Official Data Sanitization & Compliance Portal',
      certificateStandard: 'ZERO-PII-CLIENT-EXECUTION-ATTESTATION-V1',
      generatedAt: new Date().toISOString(),
      zeroRawPiiTransmitted: true,
      summary: buildAuditSummary(audits),
      records: audits,
    };

    if (req.query.download === '1') {
      const filename =
        idParam !== null
          ? `pii-shield-certificate-${audits[0].certificateId}.json`
          : 'pii-shield-compliance-ledger.json';
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    }
    return res.json(payload);
  });

  app.delete('/api/audits/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid audit ID.' });
    }
    const info = db.prepare('DELETE FROM audits WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Audit record not found.' });
    }
    return res.json({ deleted: true, id });
  });

  app.get('/api/presets', (_req, res) => {
    const rows = db.prepare('SELECT * FROM presets ORDER BY is_default DESC, id ASC').all();
    return res.json({ presets: rows.map(mapPresetRow) });
  });

  app.post('/api/presets', (req, res) => {
    const parsed = createPresetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid policy preset configuration.',
        details: parsed.error.flatten(),
      });
    }

    const data = parsed.data;
    const createdAt = new Date().toISOString();

    try {
      const info = db
        .prepare(`
          INSERT INTO presets (
            name, department, description, redaction_mode, typed_labels,
            enabled_detectors, is_default, created_at
          ) VALUES (
            @name, @department, @description, @redaction_mode, @typed_labels,
            @enabled_detectors, 0, @created_at
          )
        `)
        .run({
          name: data.name,
          department: data.department,
          description: data.description,
          redaction_mode: data.redactionMode,
          typed_labels: data.typedLabels ? 1 : 0,
          enabled_detectors: JSON.stringify(data.enabledDetectors),
          created_at: createdAt,
        });

      const created = db.prepare('SELECT * FROM presets WHERE id = ?').get(info.lastInsertRowid);
      return res.status(201).json({ preset: mapPresetRow(created) });
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({
          error: 'DUPLICATE_PRESET',
          message: `A policy preset named "${data.name}" already exists.`,
        });
      }
      throw error;
    }
  });

  app.delete('/api/presets/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid preset ID.' });
    }

    const existing = db.prepare('SELECT * FROM presets WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Policy preset not found.' });
    }

    if (existing.is_default === 1) {
      return res.status(403).json({
        error: 'PROTECTED_PRESET',
        message: 'System baseline compliance presets cannot be deleted.',
      });
    }

    db.prepare('DELETE FROM presets WHERE id = ?').run(id);
    return res.json({ deleted: true, id });
  });

  app.use((err, _req, res, _next) => {
    console.error('Unhandled API Error:', err);
    return res.status(500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
    });
  });

  return app;
}
