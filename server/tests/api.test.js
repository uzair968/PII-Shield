import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { initDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

async function withServer(fn) {
  const db = initDatabase(':memory:');
  const app = createApp(db);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
}

test('Health endpoint reports database connected', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
    assert.equal(body.zeroPiiPolicy, true);
  });
});

test('Presets boot with 3 seeded defaults and allow creating/deleting custom presets', async () => {
  await withServer(async (baseUrl) => {
    const listRes = await fetch(`${baseUrl}/api/presets`);
    assert.equal(listRes.status, 200);
    const { presets } = await listRes.json();
    assert.equal(presets.length, 3);
    assert.deepEqual(
      presets.map((p) => p.name),
      ['Standard Gov Compliance', 'Financial & PCI-DSS', 'Support Desk Minimal']
    );

    // Protect default preset from deletion
    const delDefault = await fetch(`${baseUrl}/api/presets/${presets[0].id}`, { method: 'DELETE' });
    assert.equal(delDefault.status, 403);

    // Create custom preset
    const createRes = await fetch(`${baseUrl}/api/presets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Healthcare / Clinical',
        department: 'Ministry of Health',
        description: 'Masks patient contact details and Aadhaar',
        redactionMode: 'partial',
        typedLabels: true,
        enabledDetectors: {
          email: true,
          phone: true,
          ipv4: false,
          pan: false,
          aadhaar: true,
          creditCard: true,
        },
      }),
    });
    assert.equal(createRes.status, 201);
    const { preset } = await createRes.json();
    assert.equal(preset.isDefault, false);

    // Delete custom preset
    const delCustom = await fetch(`${baseUrl}/api/presets/${preset.id}`, { method: 'DELETE' });
    assert.equal(delCustom.status, 200);
  });
});

test('Audits reject unexpected raw text fields and store/export anonymized metadata', async () => {
  await withServer(async (baseUrl) => {
    const rejectRes = await fetch(`${baseUrl}/api/audits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'sample.csv',
        fileType: 'csv',
        redactionMode: 'full',
        typedLabels: true,
        policyName: 'Standard Gov Compliance',
        totalCharacters: 500,
        totalEntities: 5,
        luhnBlockedCount: 2,
        entityCounts: { email: 1, phone: 1, ipv4: 1, pan: 1, aadhaar: 0, creditCard: 1 },
        enabledDetectors: ['email', 'phone', 'ipv4', 'pan', 'aadhaar', 'creditCard'],
        rawText: 'SENSITIVE_PII_LEAK',
      }),
    });
    assert.equal(rejectRes.status, 400);
    const errBody = await rejectRes.json();
    assert.equal(errBody.error, 'ZERO_PII_POLICY_VIOLATION');

    const validRes = await fetch(`${baseUrl}/api/audits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'sample.csv',
        fileType: 'csv',
        redactionMode: 'full',
        typedLabels: true,
        policyName: 'Standard Gov Compliance',
        totalCharacters: 500,
        totalEntities: 5,
        luhnBlockedCount: 2,
        entityCounts: { email: 1, phone: 1, ipv4: 1, pan: 1, aadhaar: 0, creditCard: 1 },
        enabledDetectors: ['email', 'phone', 'ipv4', 'pan', 'aadhaar', 'creditCard'],
      }),
    });
    assert.equal(validRes.status, 201);
    const { audit } = await validRes.json();
    assert.ok(audit.certificateId.startsWith('CERT-'));

    const csvRes = await fetch(`${baseUrl}/api/audits/export?format=csv`);
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('CertificateID,TimestampUTC'));
    assert.ok(csvText.includes(audit.certificateId));

    const delRes = await fetch(`${baseUrl}/api/audits/${audit.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
  });
});
