const settingsModel = require('../models/settingsModel');

exports.getSettings = async (_req, res, next) => {
  try {
    const settings = await settingsModel.getSettings();
    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const updated = await settingsModel.updateSettings(req.body || {});
    res.status(200).json({
      success: true,
      message: 'System preferences saved to database.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};
