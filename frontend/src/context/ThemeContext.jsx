import { createContext, useContext, useEffect, useState } from 'react';
import { settingsApi } from '../services/api';

const ThemeContext = createContext(null);

const SETTINGS_KEY = 'courseflow_settings_v2';

const defaultSettings = {
  theme: 'dark',
  institutionName: 'CourseFlow Institute of Technology',
  academicYear: '2026-2027',
  defaultPageSize: 10,
  autoRefreshStats: true,
};

export function ThemeProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      if (saved) {
        return { ...defaultSettings, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return defaultSettings;
  });

  useEffect(() => {
    let active = true;
    settingsApi
      .getSettings()
      .then((serverSettings) => {
        if (active && serverSettings) {
          setSettings((prev) => ({ ...prev, ...serverSettings }));
        }
      })
      .catch(() => {
        // fallback cleanly to local preferences when offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  const toggleTheme = () => {
    setSettings((prev) => {
      const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
      const next = { ...prev, theme: nextTheme };
      settingsApi.updateSettings({ theme: nextTheme }).catch(() => {});
      return next;
    });
  };

  const updateSettings = async (patch, { sync = false } = {}) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (sync) {
      const res = await settingsApi.updateSettings(patch);
      if (res?.data) {
        setSettings((prev) => ({ ...prev, ...res.data }));
      }
      return res;
    }
    return null;
  };

  const resetSettings = async ({ sync = false } = {}) => {
    setSettings(defaultSettings);
    if (sync) {
      return settingsApi.updateSettings(defaultSettings);
    }
    return null;
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: settings.theme,
        isDark: settings.theme === 'dark',
        settings,
        toggleTheme,
        updateSettings,
        resetSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
