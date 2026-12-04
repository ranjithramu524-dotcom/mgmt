const { getPool } = require('../config/db');

const DEFAULT_SETTINGS = {
  institutionName: 'CourseFlow Institute of Technology',
  academicYear: '2026-2027',
  defaultPageSize: 10,
  theme: 'dark',
};

function mapSettingsRow(row) {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    institutionName: row.institution_name || DEFAULT_SETTINGS.institutionName,
    academicYear: row.academic_year || DEFAULT_SETTINGS.academicYear,
    defaultPageSize: Number(row.default_page_size) || DEFAULT_SETTINGS.defaultPageSize,
    theme: row.theme === 'light' ? 'light' : 'dark',
    updatedAt: row.updated_at || null,
  };
}

async function getSettings() {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM system_settings WHERE id = 1 LIMIT 1');
  if (!rows.length) {
    await pool.query(
      `INSERT IGNORE INTO system_settings (id, institution_name, academic_year, default_page_size, theme)
       VALUES (1, ?, ?, ?, ?)`,
      [
        DEFAULT_SETTINGS.institutionName,
        DEFAULT_SETTINGS.academicYear,
        DEFAULT_SETTINGS.defaultPageSize,
        DEFAULT_SETTINGS.theme,
      ]
    );
    return { ...DEFAULT_SETTINGS };
  }
  return mapSettingsRow(rows[0]);
}

async function updateSettings(patch) {
  const pool = getPool();
  const current = await getSettings();
  const next = {
    institutionName: String(patch.institutionName || current.institutionName).trim().slice(0, 150),
    academicYear: String(patch.academicYear || current.academicYear).trim().slice(0, 30),
    defaultPageSize: Math.min(50, Math.max(5, Number(patch.defaultPageSize) || current.defaultPageSize)),
    theme: patch.theme === 'light' ? 'light' : patch.theme === 'dark' ? 'dark' : current.theme,
  };

  await pool.query(
    `INSERT INTO system_settings (id, institution_name, academic_year, default_page_size, theme)
     VALUES (1, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       institution_name = VALUES(institution_name),
       academic_year = VALUES(academic_year),
       default_page_size = VALUES(default_page_size),
       theme = VALUES(theme),
       updated_at = CURRENT_TIMESTAMP`,
    [next.institutionName, next.academicYear, next.defaultPageSize, next.theme]
  );

  return getSettings();
}

module.exports = {
  DEFAULT_SETTINGS,
  getSettings,
  updateSettings,
};
