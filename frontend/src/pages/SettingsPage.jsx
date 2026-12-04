import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Moon,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  Server,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { studentApi } from '../services/api';

export default function SettingsPage() {
  const { isDark, settings, updateSettings, resetSettings } = useTheme();
  const { toast } = useToast();

  const [formState, setFormState] = useState({
    institutionName: settings.institutionName,
    academicYear: settings.academicYear,
    defaultPageSize: settings.defaultPageSize,
    theme: settings.theme,
  });
  const [health, setHealth] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  useEffect(() => {
    setFormState({
      institutionName: settings.institutionName,
      academicYear: settings.academicYear,
      defaultPageSize: settings.defaultPageSize,
      theme: settings.theme,
    });
  }, [settings]);

  const checkBackendHealth = async () => {
    try {
      setCheckingHealth(true);
      const data = await studentApi.getHealth();
      setHealth({ ok: true, ...data });
    } catch (err) {
      setHealth({
        ok: false,
        message: err?.message || 'Backend API unreachable',
      });
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    checkBackendHealth();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updateSettings(formState, { sync: true });
      toast.success('System preferences saved to MySQL database.', 'Settings Updated');
    } catch {
      await updateSettings(formState, { sync: false });
      toast.warning('Preferences saved locally; backend database sync failed.', 'Offline Save');
    }
  };

  const handleReset = async () => {
    const defaults = {
      institutionName: 'CourseFlow Institute of Technology',
      academicYear: '2026-2027',
      defaultPageSize: 10,
      theme: 'dark',
    };
    setFormState(defaults);
    try {
      await resetSettings({ sync: true });
      toast.info('Default settings restored in database.');
    } catch {
      await resetSettings({ sync: false });
      toast.info('Default settings restored locally.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Live API & MongoDB Connection Status */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Backend & MySQL Connectivity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time Express API and mysql2 connection pool diagnostics
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={checkBackendHealth}
            disabled={checkingHealth}
            className="btn-secondary py-2 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
            Test Connection
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/60">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Server className="h-3.5 w-3.5" /> API Server
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              {health?.ok ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Connected
                </>
              ) : (
                <span className="text-rose-500">Disconnected</span>
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/60">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Database State
            </p>
            <p className="mt-1.5 text-sm font-bold capitalize text-slate-900 dark:text-white">
              {health?.database?.readyStateLabel || 'Unknown'}
            </p>
          </div>

          <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/60">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Database Mode
            </p>
            <p className="mt-1.5 font-mono text-xs font-bold text-crimson-600 dark:text-crimson-300">
              {health?.database?.engine || 'mysql'} ({health?.database?.database || 'student_management_db'})
            </p>
          </div>
        </div>
      </div>

      {/* Appearance & Institutional Settings */}
      <form onSubmit={handleSave} className="glass-card p-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Appearance & Workspace Preferences
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Customize theme mode, institutional metadata, and default table pagination
          </p>
        </div>

        {/* Theme Selector */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Color Theme
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setFormState((s) => ({ ...s, theme: 'light' }));
                updateSettings({ theme: 'light' });
              }}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
                !isDark
                  ? 'border-crimson-500 bg-crimson-50/70 ring-2 ring-crimson-500/20 dark:bg-crimson-900/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-rose-900/40'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Sun className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Light Mode</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Crisp white & crimson red workspace
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFormState((s) => ({ ...s, theme: 'dark' }));
                updateSettings({ theme: 'dark' });
              }}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
                isDark
                  ? 'border-crimson-500 bg-crimson-900/35 ring-2 ring-crimson-500/25'
                  : 'border-slate-200 hover:border-slate-300 dark:border-rose-900/40'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-crimson-500/20 text-crimson-400">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Dark Mode</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Deep obsidian crimson glassmorphism
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Institution Name
            </label>
            <input
              type="text"
              value={formState.institutionName}
              onChange={(e) =>
                setFormState((s) => ({ ...s, institutionName: e.target.value }))
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Active Academic Year
            </label>
            <select
              value={formState.academicYear}
              onChange={(e) =>
                setFormState((s) => ({ ...s, academicYear: e.target.value }))
              }
              className="input-field"
            >
              {['2024-2025', '2025-2026', '2026-2027', '2027-2028', '2028-2029'].map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Default Directory Page Size
            </label>
            <select
              value={formState.defaultPageSize}
              onChange={(e) =>
                setFormState((s) => ({ ...s, defaultPageSize: Number(e.target.value) }))
              }
              className="input-field"
            >
              {[5, 10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size} students per page
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-700/60">
          <button type="button" onClick={handleReset} className="btn-secondary">
            <RotateCcw className="h-4 w-4" />
            Reset Defaults
          </button>
          <button type="submit" className="btn-primary">
            <Save className="h-4 w-4" />
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
