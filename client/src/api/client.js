const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function handleResponse(res) {
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let errorMessage = `Request failed with status ${res.status}`;
    if (contentType.includes('application/json')) {
      const errBody = await res.json().catch(() => null);
      if (errBody?.message) errorMessage = errBody.message;
    }
    const error = new Error(errorMessage);
    error.status = res.status;
    throw error;
  }
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text();
}

export async function fetchHealth() {
  const res = await fetch('/api/health');
  return handleResponse(res);
}

export async function fetchAudits({ search = '', mode = '' } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (mode) params.set('mode', mode);
  const qs = params.toString();
  const res = await fetch(`/api/audits${qs ? `?${qs}` : ''}`);
  return handleResponse(res);
}

/**
 * Strictly transmits ONLY anonymized metadata counts and policy identifiers.
 * Raw document text and detected PII entities NEVER leave the browser.
 */
export async function saveAnonymizedAudit({
  fileName,
  fileType,
  redactionMode,
  typedLabels,
  policyName,
  totalCharacters,
  totalEntities,
  luhnBlockedCount,
  entityCounts,
  enabledDetectors,
}) {
  const payload = {
    fileName,
    fileType,
    redactionMode,
    typedLabels: Boolean(typedLabels),
    policyName,
    totalCharacters,
    totalEntities,
    luhnBlockedCount,
    entityCounts: {
      email: entityCounts.email || 0,
      phone: entityCounts.phone || 0,
      ipv4: entityCounts.ipv4 || 0,
      pan: entityCounts.pan || 0,
      aadhaar: entityCounts.aadhaar || 0,
      creditCard: entityCounts.creditCard || 0,
    },
    enabledDetectors,
  };

  const res = await fetch('/api/audits', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function deleteAudit(id) {
  const res = await fetch(`/api/audits/${id}`, { method: 'DELETE' });
  return handleResponse(res);
}

export async function fetchComplianceCertificate(id) {
  const res = await fetch(`/api/audits/export?format=json&id=${encodeURIComponent(id)}`);
  return handleResponse(res);
}

export function getAuditExportUrl(format = 'json', id = null) {
  const params = new URLSearchParams({ format, download: '1' });
  if (id !== null && id !== undefined) {
    params.set('id', String(id));
  }
  return `/api/audits/export?${params.toString()}`;
}

export async function fetchPresets() {
  const res = await fetch('/api/presets');
  return handleResponse(res);
}

export async function createPreset(preset) {
  const res = await fetch('/api/presets', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(preset),
  });
  return handleResponse(res);
}

export async function deletePreset(id) {
  const res = await fetch(`/api/presets/${id}`, { method: 'DELETE' });
  return handleResponse(res);
}
