import React, { useState } from 'react';
import {
  Search,
  Download,
  Trash2,
  Award,
  FileSpreadsheet,
  FileJson,
  RefreshCw,
  ShieldCheck,
  X,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { PII_CATEGORIES } from '../engine/piiEngine';
import { fetchComplianceCertificate, getAuditExportUrl } from '../api/client';

const MODE_LABELS = {
  full: 'Full Mask',
  partial: 'Partial Mask',
  pseudonym: 'Pseudonymization',
};

export default function AuditHistoryTab({
  audits,
  summary,
  loading,
  search,
  onSearchChange,
  modeFilter,
  onModeFilterChange,
  onRefresh,
  onDeleteAudit,
}) {
  const [certificateModal, setCertificateModal] = useState(null);
  const [loadingCert, setLoadingCert] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleViewCertificate = async (auditId) => {
    setLoadingCert(true);
    try {
      const data = await fetchComplianceCertificate(auditId);
      setCertificateModal(data);
    } catch (err) {
      console.error('Certificate fetch error:', err);
    } finally {
      setLoadingCert(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDeleteAudit(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Aggregate Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Aggregate audit analytics">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hc-surface">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 hc-muted">
            Total Logged Audit Runs
          </span>
          <div className="mt-1.5 text-3xl font-extrabold text-[#0b2d5c] hc-heading">
            {summary?.totalRuns ?? 0}
          </div>
          <p className="text-xs text-slate-600 mt-1 hc-muted">
            Persisted in SQLite compliance ledger
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hc-surface">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 hc-muted">
            Cumulative PII Entities Sanitized
          </span>
          <div className="mt-1.5 text-3xl font-extrabold text-[#0b2d5c] hc-heading">
            {(summary?.totalEntitiesRedacted ?? 0).toLocaleString()}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Object.values(PII_CATEGORIES).map((cat) => (
              <span
                key={cat.key}
                className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${cat.badgeClass}`}
              >
                {cat.shortLabel}: {summary?.categoryTotals?.[cat.key] ?? 0}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-xs hc-surface">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 hc-heading">
            Cumulative Luhn False Positives Blocked
          </span>
          <div className="mt-1.5 text-3xl font-extrabold text-emerald-700 hc-heading">
            {(summary?.totalLuhnBlocked ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-slate-600 mt-1 hc-muted">
            Non-Luhn numeric IDs safely preserved across runs
          </p>
        </div>
      </section>

      {/* Filter & Export Controls */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 hc-surface">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-56">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Filter by file name, Certificate ID, or policy..."
                aria-label="Filter audit logs"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] hc-surface"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <select
                value={modeFilter}
                onChange={(e) => onModeFilterChange(e.target.value)}
                aria-label="Filter by redaction mode"
                className="text-sm rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] hc-surface"
              >
                <option value="">All Redaction Modes</option>
                <option value="full">Full Mask</option>
                <option value="partial">Partial Mask</option>
                <option value="pseudonym">Pseudonymization</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer hc-btn-secondary"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={getAuditExportUrl('json')}
              download
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 transition-colors hc-btn-secondary"
            >
              <FileJson className="w-3.5 h-3.5 text-[#0b2d5c]" aria-hidden="true" />
              <span>Export Ledger (JSON)</span>
            </a>
            <a
              href={getAuditExportUrl('csv')}
              download
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b2d5c] hover:bg-[#082247] text-white text-xs font-semibold transition-colors hc-btn-primary"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Export Ledger (CSV)</span>
            </a>
          </div>
        </div>
      </section>

      {/* Audit Ledger Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden hc-surface">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between hc-surface-alt">
          <h2 className="text-sm font-bold text-[#0b2d5c] hc-heading">
            Anonymized Compliance Audit Ledger (Zero Raw PII Stored)
          </h2>
          <span className="text-xs font-semibold text-slate-600 hc-muted">
            Showing {audits.length} record{audits.length === 1 ? '' : 's'}
          </span>
        </div>

        {audits.length === 0 ? (
          <div className="p-10 text-center">
            <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-700 hc-muted">
              No audit records match the current view.
            </p>
            <p className="text-xs text-slate-500 mt-1 hc-muted">
              Run a sanitization in the workspace and click &ldquo;Save Anonymized Audit&rdquo; to log an entry.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider hc-surface-alt">
                <tr>
                  <th className="px-4 py-3 text-left font-bold">Certificate ID &amp; Time</th>
                  <th className="px-4 py-3 text-left font-bold">Source File</th>
                  <th className="px-4 py-3 text-left font-bold">Policy &amp; Mode</th>
                  <th className="px-4 py-3 text-left font-bold">Redacted Entity Breakdown</th>
                  <th className="px-4 py-3 text-right font-bold">Luhn Blocked</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.map((audit) => (
                  <tr key={audit.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-[#0b2d5c] hc-heading">
                        {audit.certificateId}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 hc-muted">
                        {new Date(audit.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 hc-heading">{audit.fileName}</div>
                      <div className="text-[11px] text-slate-500 hc-muted">
                        {audit.fileType.toUpperCase()} • {audit.totalCharacters.toLocaleString()} chars
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800 hc-muted">{audit.policyName}</div>
                      <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-[11px] font-semibold text-slate-700">
                        {MODE_LABELS[audit.redactionMode] || audit.redactionMode}
                        {audit.redactionMode === 'full' && audit.typedLabels ? ' (Typed)' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {Object.values(PII_CATEGORIES).map((cat) => {
                          const cnt = audit.entityCounts?.[cat.key] ?? 0;
                          if (cnt === 0) return null;
                          return (
                            <span
                              key={cat.key}
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${cat.badgeClass}`}
                            >
                              {cat.shortLabel}: {cnt}
                            </span>
                          );
                        })}
                        {audit.totalEntities === 0 && (
                          <span className="text-slate-400 italic">0 entities detected</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold">
                        {audit.luhnBlockedCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={loadingCert}
                          onClick={() => handleViewCertificate(audit.id)}
                          title="View Compliance Certificate"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-blue-50 text-[#0b2d5c] font-semibold cursor-pointer hc-btn-secondary"
                        >
                          <Award className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Certificate</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === audit.id}
                          onClick={() => handleDelete(audit.id)}
                          title="Delete Audit Record"
                          aria-label={`Delete audit ${audit.certificateId}`}
                          className="inline-flex items-center p-1.5 rounded border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-300 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Compliance Certificate Modal */}
      {certificateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-modal-title"
        >
          <div className="bg-white rounded-xl border-2 border-[#0b2d5c] shadow-2xl max-w-2xl w-full overflow-hidden hc-surface">
            <div className="bg-[#071e3f] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-300" aria-hidden="true" />
                <h3 id="cert-modal-title" className="text-sm font-bold tracking-wide uppercase">
                  Official Zero-PII Sanitization Compliance Certificate
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCertificateModal(null)}
                aria-label="Close certificate preview"
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-950">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-bold">Attestation: {certificateModal.certificateStandard}</div>
                  <div className="mt-0.5 text-emerald-800">
                    All scanning, Luhn validation, and redaction executed strictly client-side. Zero raw PII was transmitted to or stored on the compliance server.
                  </div>
                </div>
              </div>

              {certificateModal.records?.[0] && (
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-lg border border-slate-200 hc-surface-alt">
                  <div>
                    <span className="text-slate-500 block hc-muted">Certificate ID</span>
                    <span className="font-mono font-bold text-[#0b2d5c] hc-heading">
                      {certificateModal.records[0].certificateId}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block hc-muted">Timestamp (UTC)</span>
                    <span className="font-semibold">
                      {certificateModal.records[0].createdAt}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block hc-muted">Source File</span>
                    <span className="font-semibold">
                      {certificateModal.records[0].fileName} ({certificateModal.records[0].fileType})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block hc-muted">Applied Policy</span>
                    <span className="font-semibold">
                      {certificateModal.records[0].policyName} — {MODE_LABELS[certificateModal.records[0].redactionMode]}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block hc-muted">Total Entities Redacted</span>
                    <span className="font-bold text-sm text-[#0b2d5c] hc-heading">
                      {certificateModal.records[0].totalEntities}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block hc-muted">Luhn False Positives Blocked</span>
                    <span className="font-bold text-sm text-emerald-700">
                      {certificateModal.records[0].luhnBlockedCount}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200">
                {certificateModal.records?.[0] && (
                  <>
                    <a
                      href={getAuditExportUrl('json', certificateModal.records[0].id)}
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-slate-800 hc-btn-secondary"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download JSON Certificate</span>
                    </a>
                    <a
                      href={getAuditExportUrl('csv', certificateModal.records[0].id)}
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b2d5c] hover:bg-[#082247] text-white font-semibold hc-btn-primary"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download CSV Certificate</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
