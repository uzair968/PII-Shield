import React, { useCallback, useEffect, useState } from 'react';
import PortalHeader from './components/PortalHeader';
import SanitizationWorkspace from './components/SanitizationWorkspace';
import AuditHistoryTab from './components/AuditHistoryTab';
import PolicyPresetsTab from './components/PolicyPresetsTab';
import { DEFAULT_ENABLED_DETECTORS } from './engine/piiEngine';
import {
  fetchHealth,
  fetchAudits,
  saveAnonymizedAudit,
  deleteAudit,
  fetchPresets,
  createPreset,
  deletePreset,
} from './api/client';

export default function App() {
  const [activeTab, setActiveTab] = useState('workspace');
  const [fontScale, setFontScale] = useState('md');
  const [highContrast, setHighContrast] = useState(false);

  // Backend state
  const [health, setHealth] = useState(null);
  const [presets, setPresets] = useState([]);
  const [audits, setAudits] = useState([]);
  const [auditSummary, setAuditSummary] = useState(null);
  const [loadingAudits, setLoadingAudits] = useState(false);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditModeFilter, setAuditModeFilter] = useState('');

  // Client-only workspace state (never leaves browser)
  const [rawText, setRawText] = useState('');
  const [fileMeta, setFileMeta] = useState({
    fileName: 'manual_input.txt',
    fileType: 'manual',
    sizeBytes: 0,
  });
  const [enabledDetectors, setEnabledDetectors] = useState({ ...DEFAULT_ENABLED_DETECTORS });
  const [redactionMode, setRedactionMode] = useState('full');
  const [typedLabels, setTypedLabels] = useState(true);
  const [activePolicyName, setActivePolicyName] = useState('Standard Gov Compliance');

  // Sync accessibility classes on <html>
  useEffect(() => {
    document.documentElement.dataset.fontScale = fontScale;
  }, [fontScale]);

  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  const loadAudits = useCallback(async () => {
    setLoadingAudits(true);
    try {
      const data = await fetchAudits({ search: auditSearch, mode: auditModeFilter });
      setAudits(data.audits || []);
      setAuditSummary(data.summary || null);
    } catch (err) {
      console.error('Failed to load audits:', err);
    } finally {
      setLoadingAudits(false);
    }
  }, [auditSearch, auditModeFilter]);

  const loadPresets = useCallback(async () => {
    try {
      const data = await fetchPresets();
      setPresets(data.presets || []);
    } catch (err) {
      console.error('Failed to load presets:', err);
    }
  }, []);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: 'error', database: 'disconnected' }));
    loadPresets();
  }, [loadPresets]);

  useEffect(() => {
    loadAudits();
  }, [loadAudits]);

  const handleToggleDetector = (key) => {
    setEnabledDetectors((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
    setActivePolicyName('Custom Configuration');
  };

  const handleChangeRedactionMode = (mode) => {
    setRedactionMode(mode);
    setActivePolicyName('Custom Configuration');
  };

  const handleToggleTypedLabels = () => {
    setTypedLabels((prev) => !prev);
    setActivePolicyName('Custom Configuration');
  };

  const handleSelectPreset = (preset) => {
    setEnabledDetectors({ ...preset.enabledDetectors });
    setRedactionMode(preset.redactionMode);
    setTypedLabels(Boolean(preset.typedLabels));
    setActivePolicyName(preset.name);
  };

  const handleApplyPresetFromTab = (preset) => {
    handleSelectPreset(preset);
    setActiveTab('workspace');
  };

  const handleSaveAudit = async (metadata) => {
    const res = await saveAnonymizedAudit(metadata);
    await loadAudits();
    return res;
  };

  const handleDeleteAudit = async (id) => {
    await deleteAudit(id);
    await loadAudits();
  };

  const handleCreatePreset = async (presetData) => {
    await createPreset(presetData);
    await loadPresets();
  };

  const handleDeletePreset = async (id) => {
    await deletePreset(id);
    await loadPresets();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PortalHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((prev) => !prev)}
        health={health}
        auditCount={auditSummary?.totalRuns ?? audits.length}
        presetCount={presets.length}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'workspace' && (
          <SanitizationWorkspace
            rawText={rawText}
            onChangeRawText={setRawText}
            fileMeta={fileMeta}
            onChangeFileMeta={setFileMeta}
            enabledDetectors={enabledDetectors}
            onToggleDetector={handleToggleDetector}
            redactionMode={redactionMode}
            onChangeRedactionMode={handleChangeRedactionMode}
            typedLabels={typedLabels}
            onToggleTypedLabels={handleToggleTypedLabels}
            activePolicyName={activePolicyName}
            onSelectPreset={handleSelectPreset}
            presets={presets}
            onSaveAudit={handleSaveAudit}
            highContrast={highContrast}
          />
        )}

        {activeTab === 'audits' && (
          <AuditHistoryTab
            audits={audits}
            summary={auditSummary}
            loading={loadingAudits}
            search={auditSearch}
            onSearchChange={setAuditSearch}
            modeFilter={auditModeFilter}
            onModeFilterChange={setAuditModeFilter}
            onRefresh={loadAudits}
            onDeleteAudit={handleDeleteAudit}
          />
        )}

        {activeTab === 'presets' && (
          <PolicyPresetsTab
            presets={presets}
            activePolicyName={activePolicyName}
            onApplyPreset={handleApplyPresetFromTab}
            onCreatePreset={handleCreatePreset}
            onDeletePreset={handleDeletePreset}
          />
        )}
      </main>

      <footer className="bg-[#071e3f] text-slate-300 border-t border-[#0f3469] py-4 text-xs mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            PII Shield — Official Data Sanitization &amp; Compliance Portal • Strict Zero-PII Server Architecture
          </span>
          <span className="text-sky-200 font-medium">
            All regex scanning, Luhn Mod-10 verification &amp; masking run 100% locally in your browser.
          </span>
        </div>
      </footer>
    </div>
  );
}
