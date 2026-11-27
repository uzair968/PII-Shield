import React from 'react';
import {
  ShieldCheck,
  Lock,
  FileSearch,
  ClipboardList,
  Sliders,
  Contrast,
  Database,
} from 'lucide-react';

export default function PortalHeader({
  activeTab,
  onSelectTab,
  fontScale,
  onChangeFontScale,
  highContrast,
  onToggleHighContrast,
  health,
  auditCount,
  presetCount,
}) {
  const tabs = [
    {
      id: 'workspace',
      label: 'Sanitization Workspace',
      icon: FileSearch,
      badge: null,
    },
    {
      id: 'audits',
      label: 'Audit History & Analytics',
      icon: ClipboardList,
      badge: auditCount,
    },
    {
      id: 'presets',
      label: 'Policy Presets',
      icon: Sliders,
      badge: presetCount,
    },
  ];

  const dbConnected = health?.database === 'connected';

  return (
    <header className="sticky top-0 z-30 shadow-sm">
      {/* Top Official Utility Bar */}
      <div className="bg-[#071e3f] text-slate-100 border-b border-[#0f3469]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-semibold tracking-wider uppercase text-sky-200 truncate">
              Official Data Sanitization &amp; Compliance Portal
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0d2c59] text-slate-200 border border-[#1a4480]">
              <Database className="w-3 h-3 text-sky-300" aria-hidden="true" />
              <span>
                Compliance Ledger:{' '}
                <strong className={dbConnected ? 'text-emerald-300' : 'text-amber-300'}>
                  {dbConnected ? 'Connected (SQLite)' : 'Checking...'}
                </strong>
              </span>
            </span>
          </div>

          {/* Accessibility Controls */}
          <div className="flex items-center gap-2 shrink-0" role="group" aria-label="Accessibility controls">
            <span className="hidden sm:inline text-slate-300 mr-1">Text Size:</span>
            <div className="inline-flex rounded border border-[#1d4682] overflow-hidden">
              {[
                { key: 'sm', label: 'A-', title: 'Decrease text size' },
                { key: 'md', label: 'A', title: 'Default text size' },
                { key: 'lg', label: 'A+', title: 'Increase text size' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  title={item.title}
                  aria-pressed={fontScale === item.key}
                  onClick={() => onChangeFontScale(item.key)}
                  className={`px-2 py-0.5 text-xs font-semibold transition-colors cursor-pointer ${
                    fontScale === item.key
                      ? 'bg-white text-[#071e3f]'
                      : 'bg-[#0b264e] text-slate-200 hover:bg-[#14376c]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleHighContrast}
              aria-pressed={highContrast}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-xs font-semibold transition-colors cursor-pointer ${
                highContrast
                  ? 'bg-amber-400 text-black border-white'
                  : 'bg-[#0b264e] text-slate-100 border-[#1d4682] hover:bg-[#14376c]'
              }`}
            >
              <Contrast className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{highContrast ? 'Standard View' : 'High Contrast'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Tricolor Top Accent Strip */}
      <div className="h-1 w-full flex" aria-hidden="true">
        <div className="flex-1 bg-[#FF9933]" />
        <div className="flex-1 bg-white" />
        <div className="flex-1 bg-[#138808]" />
      </div>

      {/* Main Crisp White Official Header */}
      <div className="bg-white border-b border-slate-200 hc-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-[#0b2d5c] text-white flex items-center justify-center shadow-sm border border-[#16427d] shrink-0">
              <ShieldCheck className="w-7 h-7 text-amber-300" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0b2d5c] hc-heading">
                  PII Shield
                </h1>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-[#0b2d5c] border border-slate-300">
                  NIC / USWDS Standard
                </span>
              </div>
              <p className="text-sm text-slate-600 hc-muted">
                Official Data Sanitization &amp; Zero-Leakage Compliance Portal
              </p>
            </div>
          </div>

          {/* Live Green Security Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-semibold shadow-xs self-start md:self-auto">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
            </span>
            <Lock className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>100% Client-Side Redaction • Zero Raw PII Sent to Server</span>
          </div>
        </div>

        {/* Clean Multi-Tab Navigation */}
        <nav
          aria-label="Primary portal navigation"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto border-t border-slate-100"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-3 whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#0b2d5c] text-[#0b2d5c] bg-slate-50/80 hc-heading'
                    : 'border-transparent text-slate-600 hover:text-[#0b2d5c] hover:bg-slate-50 hc-muted'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-[#0b2d5c] hc-heading' : 'text-slate-400 group-hover:text-[#0b2d5c]'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {tab.badge !== null && tab.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      isActive
                        ? 'bg-[#0b2d5c] text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
