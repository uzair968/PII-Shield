import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Shield,
  ArrowRightCircle,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { DEFAULT_ENABLED_DETECTORS, PII_CATEGORIES } from '../engine/piiEngine';

const MODE_LABELS = {
  full: 'Full Mask',
  partial: 'Partial Mask',
  pseudonym: 'Pseudonymization',
};

export default function PolicyPresetsTab({
  presets,
  activePolicyName,
  onApplyPreset,
  onCreatePreset,
  onDeletePreset,
}) {
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [description, setDescription] = useState('');
  const [redactionMode, setRedactionMode] = useState('full');
  const [typedLabels, setTypedLabels] = useState(true);
  const [enabledDetectors, setEnabledDetectors] = useState({ ...DEFAULT_ENABLED_DETECTORS });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const toggleFormDetector = (key) => {
    setEnabledDetectors((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await onCreatePreset({
        name: name.trim(),
        department: department.trim(),
        description: description.trim(),
        redactionMode,
        typedLabels: redactionMode === 'full' ? typedLabels : false,
        enabledDetectors,
      });
      setName('');
      setDepartment('');
      setDescription('');
      setRedactionMode('full');
      setTypedLabels(true);
      setEnabledDetectors({ ...DEFAULT_ENABLED_DETECTORS });
      setFeedback({ type: 'success', message: 'Department compliance policy preset saved to SQLite.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save policy preset.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Saved Policy Presets List */}
      <section className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0b2d5c] hc-heading">
              Department Redaction Policy Presets
            </h2>
            <p className="text-xs text-slate-600 hc-muted">
              Apply standardized compliance baselines or custom department policies directly to the workspace.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-200 text-slate-700">
            {presets.length} Policies
          </span>
        </div>

        <div className="space-y-3">
          {presets.map((preset) => {
            const isActive = preset.name === activePolicyName;
            return (
              <article
                key={preset.id}
                className={`bg-white rounded-xl border p-4 shadow-xs transition-all hc-surface ${
                  isActive
                    ? 'border-[#0b2d5c] ring-1 ring-[#0b2d5c] hc-surface-alt'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-[#0b2d5c] hc-heading">
                        {preset.name}
                      </h3>
                      {preset.isDefault ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[10px] font-bold uppercase text-blue-900">
                          <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                          System Baseline
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold uppercase text-amber-900">
                          Custom Policy
                        </span>
                      )}
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold uppercase">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-600 hc-muted">
                      Department: {preset.department}
                    </div>
                    {preset.description && (
                      <p className="text-xs text-slate-600 leading-relaxed hc-muted">
                        {preset.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onApplyPreset(preset)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b2d5c] hover:bg-[#082247] text-white text-xs font-semibold transition-colors cursor-pointer hc-btn-primary"
                    >
                      <ArrowRightCircle className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      <span>Load Policy</span>
                    </button>

                    {!preset.isDefault && (
                      <button
                        type="button"
                        onClick={() => onDeletePreset(preset.id)}
                        title="Delete custom policy preset"
                        aria-label={`Delete policy ${preset.name}`}
                        className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-300 text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 font-bold text-slate-800">
                    Mode: {MODE_LABELS[preset.redactionMode]}
                    {preset.redactionMode === 'full' && preset.typedLabels ? ' (Typed)' : ''}
                  </span>
                  {Object.values(PII_CATEGORIES).map((cat) => {
                    const enabled = preset.enabledDetectors?.[cat.key];
                    return (
                      <span
                        key={cat.key}
                        className={`px-2 py-0.5 rounded border font-semibold ${
                          enabled
                            ? cat.badgeClass
                            : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
                        }`}
                      >
                        {cat.shortLabel}
                      </span>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Right: Create Custom Policy Form */}
      <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden hc-surface">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 hc-surface-alt">
          <Shield className="w-4 h-4 text-[#0b2d5c] hc-heading" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[#0b2d5c] hc-heading">
            Create Custom Department Policy
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {feedback && (
            <div
              role="status"
              className={`p-3 rounded-lg border flex items-center gap-2 font-semibold ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div>
            <label htmlFor="policy-name" className="block font-bold text-slate-700 mb-1 hc-muted">
              Policy Name *
            </label>
            <input
              id="policy-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Healthcare / Clinical Intake"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] text-sm hc-surface"
            />
          </div>

          <div>
            <label htmlFor="policy-dept" className="block font-bold text-slate-700 mb-1 hc-muted">
              Department / Division *
            </label>
            <input
              id="policy-dept"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., Clinical Compliance Office"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] text-sm hc-surface"
            />
          </div>

          <div>
            <label htmlFor="policy-desc" className="block font-bold text-slate-700 mb-1 hc-muted">
              Compliance Notes
            </label>
            <textarea
              id="policy-desc"
              rows={2}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the regulatory scope or retention rules for this policy..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] text-sm hc-surface"
            />
          </div>

          <div>
            <label htmlFor="policy-mode" className="block font-bold text-slate-700 mb-1 hc-muted">
              Default Redaction Mode
            </label>
            <select
              id="policy-mode"
              value={redactionMode}
              onChange={(e) => setRedactionMode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0b2d5c] text-sm hc-surface"
            >
              <option value="full">Full Mask ([REDACTED])</option>
              <option value="partial">Partial Mask (Last-4 / Verification Context)</option>
              <option value="pseudonym">Consistent Pseudonymization (Token Map)</option>
            </select>
          </div>

          {redactionMode === 'full' && (
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer hc-muted">
              <input
                type="checkbox"
                checked={typedLabels}
                onChange={(e) => setTypedLabels(e.target.checked)}
                className="rounded border-slate-300 text-[#0b2d5c]"
              />
              <span>Enable typed labels (e.g., [EMAIL_REDACTED])</span>
            </label>
          )}

          <div>
            <span className="block font-bold text-slate-700 mb-2 hc-muted">
              Enabled PII Detectors
            </span>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(PII_CATEGORIES).map((cat) => (
                <label
                  key={cat.key}
                  className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer hover:border-slate-300 hc-surface"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(enabledDetectors[cat.key])}
                    onChange={() => toggleFormDetector(cat.key)}
                    className="rounded border-slate-300 text-[#0b2d5c]"
                  />
                  <span className="font-semibold text-slate-800 hc-muted">{cat.label}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0b2d5c] hover:bg-[#082247] disabled:opacity-50 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer hc-btn-primary"
          >
            <Plus className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>{submitting ? 'Saving Policy...' : 'Save Department Policy Preset'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
