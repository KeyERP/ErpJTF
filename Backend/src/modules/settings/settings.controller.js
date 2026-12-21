const { companySettingsModel, SUPPORTED_CURRENCIES } = require('./company_settings.model');

async function getCurrencySettings(req, res) {
  try {
    const settings = await companySettingsModel.getCurrencyConfig();
    return res.json({
      ok: true,
      ...settings,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

async function updateCurrencySettings(req, res) {
  try {
    const { base_currency_code } = req.body;
    if (!base_currency_code || !SUPPORTED_CURRENCIES[base_currency_code]) {
      return res.status(400).json({
        ok: false,
        error: `Invalid base_currency_code. Supported codes: ${Object.keys(SUPPORTED_CURRENCIES).join(', ')}`,
      });
    }

    const updated = await companySettingsModel.updateCurrencyConfig(base_currency_code);
    return res.json({
      ok: true,
      message: 'Base currency updated successfully',
      ...updated,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

module.exports = {
  getCurrencySettings,
  updateCurrencySettings,
};
