import React, { useMemo, useRef, useState } from 'react';
import {
  Upload,
  Sparkles,
  Trash2,
  Copy,
  Check,
  Download,
  ShieldAlert,
  ShieldCheck,
  Save,
  Eye,
  KeyRound,
  AlertCircle,
  FileText,
  Lock,
} from 'lucide-react';
import { PII_CATEGORIES, analyzeAndRedact } from '../engine/piiEngine';
import { OFFICIAL_SAMPLE_RECORD } from '../engine/sampleData';

const MODE_OPTIONS = [
  {
    id: 'full',
    label: 'Full Mask',
    desc: 'Replaces entities with [REDACTED] or typed tags',
  },
  {
    id: 'partial',
    label: 'Partial Mask',
    desc: 'Retains minimal verification context (e.g. last 4)',
  },
  {
    id: 'pseudonym',
    label: 'Consistent Pseudonymization',
    desc: 'Deterministic tokens (EMAIL_01, UID_01) across doc',
  },
];

export default function SanitizationWorkspace({
  rawText,
  onChangeRawText,
  fileMeta,
  onChangeFileMeta,
  enabledDetectors,
  onToggleDetector,
  redactionMode,
  onChangeRedactionMode,
  typedLabels,
  onToggleTypedLabels,
  activePolicyName,
  onSelectPreset,
  presets,
  onSaveAudit,
  highContrast,
}) {
  const fileInputRef = useRef(null);
  const leftPaneRef = useRef(null);
  const rightPaneRef = useRef(null);
  const isSyncingScrollRef = useRef(false);

  const [isDragging, setIsDragging] = useState(false);
  const [syncScroll, setSyncScroll] = useState(true);
  const [copied, setCopied] = useState(false);
  const [fileError, setFileError] = useState('');
  const [savingAudit, setSavingAudit] = useState(false);
  const [auditFeedback, setAuditFeedback] = useState(null);

  const analysis = useMemo(
    () =>
      analyzeAndRedact(rawText, {
        enabledDetectors,
        redactionMode,
        typedLabels,
      }),
    [rawText, enabledDetectors, redactionMode, typedLabels]
  );

  const handleLoadSample = () => {
    setFileError('');
    setAuditFeedback(null);
    onChangeRawText(OFFICIAL_SAMPLE_RECORD);
    onChangeFileMeta({
      fileName: 'official_sample_record.csv',
      fileType: 'csv',
      sizeBytes: new Blob([OFFICIAL_SAMPLE_RECORD]).size,
    });
  };

  const handleClear = () => {
    setFileError('');
    setAuditFeedback(null);
    onChangeRawText('');
    onChangeFileMeta({
      fileName: 'manual_input.txt',
      fileType: 'manual',
      sizeBytes: 0,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processBrowserFile = (file) => {
    if (!file) return;
    setFileError('');
    setAuditFeedback(null);

    const lowerName = file.name.toLowerCase();
    const isTxt = lowerName.endsWith('.txt');
    const isCsv = lowerName.endsWith('.csv');

    if (!isTxt && !isCsv) {
      setFileError('Unsupported file format. Please upload a .txt or .csv file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError('File exceeds 5 MB browser workspace limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = typeof event.target?.result === 'string' ? event.target.result : '';
      onChangeRawText(content);
      onChangeFileMeta({
        fileName: file.name,
        fileType: isCsv ? 'csv' : 'txt',
        sizeBytes: file.size,
      });
    };
    reader.onerror = () => {
      setFileError('Failed to read file locally in browser.');
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    processBrowserFile(file);
  };

  const handleSyncScroll = (source) => {
    if (!syncScroll || isSyncingScrollRef.current) return;
    const srcEl = source === 'left' ? leftPaneRef.current : rightPaneRef.current;
    const dstEl = source === 'left' ? rightPaneRef.current : leftPaneRef.current;
    if (!srcEl || !dstEl) return;

    isSyncingScrollRef.current = true;
    const srcMaxTop = srcEl.scrollHeight - srcEl.clientHeight;
    const dstMaxTop = dstEl.scrollHeight - dstEl.clientHeight;
    if (srcMaxTop > 0 && dstMaxTop > 0) {
      dstEl.scrollTop = (srcEl.scrollTop / srcMaxTop) * dstMaxTop;
    } else {
      dstEl.scrollTop = srcEl.scrollTop;
    }
    dstEl.scrollLeft = srcEl.scrollLeft;

    requestAnimationFrame(() => {
      isSyncingScrollRef.current = false;
    });
  };

  const handleCopySanitized = async () => {
    if (!analysis.sanitizedText) return;
    try {
      await navigator.clipboard.writeText(analysis.sanitizedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFileError('Clipboard access was denied by browser.');
    }
  };

  const handleDownloadSanitized = () => {
    if (!analysis.sanitizedText) return;
    const originalName = fileMeta.fileName || 'sanitized_output.txt';
    const ext = fileMeta.fileType === 'csv' || originalName.toLowerCase().endsWith('.csv') ? 'csv' : 'txt';
    const baseName = originalName.replace(/\.(txt|csv)$/i, '');
    const outFileName = `${baseName}_sanitized.${ext}`;
    const mimeType = ext === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';

    const blob = new Blob([analysis.sanitizedText], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = outFileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleSaveAuditClick = async () => {
    if (!rawText.trim()) return;
    setSavingAudit(true);
    setAuditFeedback(null);
    try {
      const activeDetectorKeys = Object.entries(enabledDetectors)
        .filter(([, enabled]) => enabled)
        .map(([key]) => key);

      const result = await onSaveAudit({
        fileName: fileMeta.fileName || 'manual_input.txt',
        fileType: fileMeta.fileType || 'manual',
        redactionMode,
        typedLabels: redactionMode === 'full' ? typedLabels : false,
        policyName: activePolicyName || 'Custom Configuration',
        totalCharacters: analysis.totalCharacters,
        totalEntities: analysis.totalEntities,
        luhnBlockedCount: analysis.luhnBlockedCount,
        entityCounts: analysis.entityCounts,
        enabledDetectors: activeDetectorKeys,
      });

      setAuditFeedback({
        type: 'success',
        message: `Anonymized audit logged under Certificate ${result.audit.certificateId}. Zero raw PII transmitted.`,
      });
    } catch (err) {
      setAuditFeedback({
        type: 'error',
        message: err.message || 'Failed to save anonymized audit record.',
      });
    } finally {
      setSavingAudit(false);
    }
  };

  const enabledCount = Object.values(enabledDetectors).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Top Policy & Redaction Controls Panel */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 hc-surface">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-[#0b2d5c] hc-heading">
              Sanitization Policy &amp; Detection Engine Configuration
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 hc-muted">
              Select a compliance policy preset or configure individual detectors and redaction modes locally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="preset-select" className="text-xs font-semibold text-slate-700 hc-muted">
              Active Policy Preset:
            </label>
            <select
              id="preset-select"
              value={
                presets.find((p) => p.name === activePolicyName)?.id ?? ''
              }
              onChange={(e) => {
                const chosen = presets.find((p) => String(p.id) === e.target.value);
                if (chosen) onSelectPreset(chosen);
              }}
              className="text-sm rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] hc-surface"
            >
              <option value="" disabled>
                Custom Configuration
              </option>
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name} ({preset.department})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Redaction Mode Selector */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 hc-muted">
              1. Redaction Mode
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {MODE_OPTIONS.map((mode) => {
                const active = redactionMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeRedactionMode(mode.id)}
                    className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                      active
                        ? 'border-[#0b2d5c] bg-blue-50/70 ring-1 ring-[#0b2d5c] hc-surface-alt'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hc-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-bold ${active ? 'text-[#0b2d5c] hc-heading' : 'text-slate-800 hc-muted'}`}>
                        {mode.label}
                      </span>
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          active ? 'border-[#0b2d5c] bg-[#0b2d5c]' : 'border-slate-400'
                        }`}
                      >
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-snug hc-muted">{mode.desc}</p>
                  </button>
                );
              })}
            </div>

            {redactionMode === 'full' && (
              <div className="mt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={typedLabels}
                  onClick={onToggleTypedLabels}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    typedLabels ? 'bg-[#0b2d5c]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                      typedLabels ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span className="text-xs font-medium text-slate-700 hc-muted">
                  Use Typed Category Labels (e.g., <code className="px-1 py-0.5 rounded bg-slate-100 text-[#0b2d5c]">[EMAIL_REDACTED]</code> instead of <code className="px-1 py-0.5 rounded bg-slate-100 text-[#0b2d5c]">[REDACTED]</code>)
                </span>
              </div>
            )}
          </div>

          {/* Entity Detectors */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 hc-muted">
                2. Active Pattern Detectors ({enabledCount}/6)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(PII_CATEGORIES).map((cat) => {
                const enabled = Boolean(enabledDetectors[cat.key]);
                const count = analysis.entityCounts[cat.key] || 0;
                const disableLast = enabled && enabledCount <= 1;
                return (
                  <label
                    key={cat.key}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold select-none transition-colors ${
                      disableLast ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                    } ${
                      enabled
                        ? 'bg-white border-slate-300 text-slate-800 shadow-2xs hc-surface-alt'
                        : 'bg-slate-100 border-slate-200 text-slate-500 hc-surface'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={enabled}
                        disabled={disableLast}
                        onChange={() => onToggleDetector(cat.key)}
                        className="rounded border-slate-300 text-[#0b2d5c] focus:ring-[#0b2d5c]"
                      />
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <span className={`px-1.5 py-0.5 rounded border text-[11px] font-bold ${cat.badgeClass}`}>
                      {count}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Telemetry KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Sanitization telemetry">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hc-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 hc-muted">
              PII Entities Redacted
            </span>
            <ShieldAlert className="w-4 h-4 text-[#0b2d5c] hc-heading" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0b2d5c] hc-heading">
            {analysis.totalEntities}
          </div>
          <p className="text-xs text-slate-500 mt-1 hc-muted">
            Deterministic overlap-resolved matches
          </p>
        </div>

        <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-xs hc-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 hc-heading">
              Luhn False Positives Blocked
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700 hc-heading">
            {analysis.luhnBlockedCount}
          </div>
          <p className="text-xs text-slate-600 mt-1 hc-muted">
            Non-Luhn 13–19 digit Order/Batch IDs preserved
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hc-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 hc-muted">
              Input Document Size
            </span>
            <FileText className="w-4 h-4 text-slate-500" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-800 hc-heading">
            {analysis.totalCharacters.toLocaleString()} <span className="text-sm font-semibold">chars</span>
          </div>
          <p className="text-xs text-slate-500 mt-1 truncate hc-muted">
            Source: {fileMeta.fileName}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hc-surface">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 hc-muted">
              Network Exposure
            </span>
            <Lock className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700 hc-heading">
            0 Bytes
          </div>
          <p className="text-xs text-slate-600 mt-1 hc-muted">
            Processed locally in browser memory
          </p>
        </div>
      </section>

      {/* Input & File Dropzone Section */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden hc-surface">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 hc-surface-alt">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#0b2d5c] hc-heading">
              Source Input (Monospace Editor &amp; Local File Dropzone)
            </h3>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
              .TXT / .CSV
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b2d5c] hover:bg-[#082247] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer hc-btn-primary"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Load Official Sample Record</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              className="hidden"
              onChange={(e) => processBrowserFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors cursor-pointer hc-btn-secondary"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload .TXT / .CSV</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!rawText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 disabled:opacity-40 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-4 transition-colors ${
            isDragging ? 'bg-blue-50 ring-2 ring-inset ring-[#0b2d5c]' : ''
          }`}
        >
          {fileError && (
            <div
              role="alert"
              className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          )}

          <textarea
            value={rawText}
            onChange={(e) => {
              setAuditFeedback(null);
              onChangeRawText(e.target.value);
              if (fileMeta.fileType === 'manual' && fileMeta.fileName === 'manual_input.txt') {
                onChangeFileMeta({
                  ...fileMeta,
                  sizeBytes: new Blob([e.target.value]).size,
                });
              }
            }}
            rows={7}
            spellCheck={false}
            aria-label="Raw input text editor"
            placeholder="Paste raw text, CSV logs, or drag & drop a .txt / .csv file here. Or click 'Load Official Sample Record' above to test all 6 PII detectors and Luhn false-positive filtering."
            className="w-full font-mono text-xs sm:text-sm leading-relaxed p-3.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] resize-y hc-surface"
          />
        </div>
      </section>

      {/* Live Side-by-Side Diff & Export */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden hc-surface">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 hc-surface-alt">
          <div className="flex items-center gap-3">
            <Eye className="w-4 h-4 text-[#0b2d5c] hc-heading" aria-hidden="true" />
            <h3 className="text-sm font-bold text-[#0b2d5c] hc-heading">
              Live Side-by-Side Verification Diff
            </h3>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer hc-muted">
              <input
                type="checkbox"
                checked={syncScroll}
                onChange={(e) => setSyncScroll(e.target.checked)}
                className="rounded border-slate-300 text-[#0b2d5c]"
              />
              <span>Synchronized Scroll</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!analysis.sanitizedText}
              onClick={handleCopySanitized}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-800 text-xs font-semibold transition-colors cursor-pointer hc-btn-secondary"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Sanitized</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!analysis.sanitizedText}
              onClick={handleDownloadSanitized}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-800 text-xs font-semibold transition-colors cursor-pointer hc-btn-secondary"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Sanitized File</span>
            </button>

            <button
              type="button"
              disabled={!rawText.trim() || savingAudit}
              onClick={handleSaveAuditClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer hc-btn-primary"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{savingAudit ? 'Logging Metadata...' : 'Save Anonymized Audit'}</span>
            </button>
          </div>
        </div>

        {auditFeedback && (
          <div
            role="status"
            className={`mx-5 mt-4 px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
              auditFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            {auditFeedback.type === 'success' ? (
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
            )}
            <span>{auditFeedback.message}</span>
          </div>
        )}

        {/* Color Legend */}
        <div className="px-5 pt-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-slate-500 uppercase tracking-wider mr-1 hc-muted">
            Detection Legend:
          </span>
          {Object.values(PII_CATEGORIES).map((cat) => (
            <span
              key={cat.key}
              className={`px-2 py-0.5 rounded border font-semibold ${cat.badgeClass}`}
            >
              {cat.shortLabel}
            </span>
          ))}
        </div>

        {/* Side-by-Side Panes */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Original Highlighted Pane */}
          <div className="flex flex-col border border-slate-300 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-300 flex items-center justify-between text-xs font-bold text-slate-700 hc-surface-alt">
              <span>Original Input (Color-Coded PII Highlights)</span>
              <span className="text-slate-500 hc-muted">{analysis.totalEntities} highlighted</span>
            </div>
            <div
              ref={leftPaneRef}
              onScroll={() => handleSyncScroll('left')}
              className="h-80 overflow-auto p-3.5 font-mono text-xs leading-6 whitespace-pre bg-white text-slate-900 hc-surface"
            >
              {rawText ? (
                analysis.segments.map((seg, idx) => {
                  if (seg.kind === 'text') {
                    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
                  }
                  const cat = PII_CATEGORIES[seg.type];
                  return (
                    <span
                      key={idx}
                      title={`${cat.label} → ${seg.replacement}`}
                      className={`px-1 py-0.5 rounded-xs cursor-help ${
                        highContrast ? cat.hcHighlightClass : cat.highlightClass
                      }`}
                    >
                      {seg.original}
                    </span>
                  );
                })
              ) : (
                <span className="text-slate-400 italic">
                  Original text with inline color-coded detections will appear here...
                </span>
              )}
            </div>
          </div>

          {/* Sanitized Output Pane */}
          <div className="flex flex-col border border-slate-300 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-emerald-50 border-b border-slate-300 flex items-center justify-between text-xs font-bold text-emerald-900 hc-surface-alt">
              <span>Sanitized Output (Zero-PII Export Ready)</span>
              <span className="text-emerald-700 hc-muted">Mode: {redactionMode.toUpperCase()}</span>
            </div>
            <div
              ref={rightPaneRef}
              onScroll={() => handleSyncScroll('right')}
              className="h-80 overflow-auto p-3.5 font-mono text-xs leading-6 whitespace-pre bg-slate-50/70 text-slate-900 hc-surface"
            >
              {analysis.sanitizedText ? (
                analysis.segments.map((seg, idx) => {
                  if (seg.kind === 'text') {
                    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
                  }
                  const cat = PII_CATEGORIES[seg.type];
                  return (
                    <span
                      key={idx}
                      title={`Sanitized ${cat.label}`}
                      className={`px-1 py-0.5 rounded-xs font-semibold border ${cat.badgeClass}`}
                    >
                      {seg.replacement}
                    </span>
                  );
                })
              ) : (
                <span className="text-slate-400 italic">
                  Sanitized output will render live here...
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pseudonym Mapping Register (Visible in Pseudonymization mode) */}
      {redactionMode === 'pseudonym' && (
        <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden hc-surface">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between hc-surface-alt">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#0b2d5c] hc-heading" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[#0b2d5c] hc-heading">
                Pseudonym Mapping Register (Browser-Only Session Table)
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-600 hc-muted">
              {analysis.pseudonymRegister.length} unique tokens mapped
            </span>
          </div>

          {analysis.pseudonymRegister.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 hc-muted">
              No recurring entities detected yet. Load the sample record or enter text to view deterministic pseudonym tokens.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider hc-surface-alt">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-bold">Pseudonym Token</th>
                    <th className="px-4 py-2.5 text-left font-bold">Entity Category</th>
                    <th className="px-4 py-2.5 text-left font-bold">Masked Verification Context</th>
                    <th className="px-4 py-2.5 text-right font-bold">Occurrence Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.pseudonymRegister.map((entry) => {
                    const cat = PII_CATEGORIES[entry.type];
                    return (
                      <tr key={entry.token} className="hover:bg-slate-50/80">
                        <td className="px-4 py-2.5 font-mono font-bold text-[#0b2d5c] hc-heading">
                          {entry.token}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded border font-semibold ${cat.badgeClass}`}>
                            {entry.categoryLabel}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-700 hc-muted">
                          {entry.maskedPreview}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-slate-900 hc-heading">
                          {entry.count}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
