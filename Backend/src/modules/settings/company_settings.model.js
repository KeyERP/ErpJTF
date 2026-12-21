const fs = require('fs').promises;
const path = require('path');
const db = require('../../config/db');

const SUPPORTED_CURRENCIES = {
  KWD: { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'KD', locale: 'ar-KW', decimals: 3, flag: '🇰🇼' },
  GBP: { code: 'GBP', name: 'British Pound Sterling', symbol: '£', locale: 'en-GB', decimals: 2, flag: '🇬🇧' },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', locale: 'de-DE', decimals: 2, flag: '🇪🇺' },
  CHF: { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', locale: 'de-CH', decimals: 2, flag: '🇨🇭' },
  SGD: { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', locale: 'en-SG', decimals: 2, flag: '🇸🇬' },
  AUD: { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', locale: 'en-AU', decimals: 2, flag: '🇦🇺' },
  CAD: { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', locale: 'en-CA', decimals: 2, flag: '🇨🇦' },
  USD: { code: 'USD', name: 'United States Dollar', symbol: '$', locale: 'en-US', decimals: 2, flag: '🇺🇸' },
  NZD: { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', locale: 'en-NZ', decimals: 2, flag: '🇳🇿' },
  AED: { code: 'AED', name: 'United Arab Emirates Dirham', symbol: 'AED', locale: 'ar-AE', decimals: 2, flag: '🇦🇪' },
  SAR: { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR', locale: 'ar-SA', decimals: 2, flag: '🇸🇦' },
  DKK: { code: 'DKK', name: 'Danish Krone', symbol: 'kr.', locale: 'da-DK', decimals: 2, flag: '🇩🇰' },
  CNY: { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', locale: 'zh-CN', decimals: 2, flag: '🇨🇳' },
  MYR: { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM', locale: 'ms-MY', decimals: 2, flag: '🇲🇾' },
  ZAR: { code: 'ZAR', name: 'South African Rand', symbol: 'R', locale: 'en-ZA', decimals: 2, flag: '🇿🇦' },
  BRL: { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', locale: 'pt-BR', decimals: 2, flag: '🇧🇷' },
  MVR: { code: 'MVR', name: 'Maldivian Rufiyaa', symbol: 'Rf', locale: 'dv-MV', decimals: 2, flag: '🇲🇻' },
  RUB: { code: 'RUB', name: 'Russian Ruble', symbol: '₽', locale: 'ru-RU', decimals: 2, flag: '🇷🇺' },
  INR: { code: 'INR', name: 'Indian Rupee', symbol: '₹', locale: 'en-IN', decimals: 2, flag: '🇮🇳' },
  PKR: { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs', locale: 'ur-PK', decimals: 2, flag: '🇵🇰' },
  LKR: { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs.', locale: 'en-LK', decimals: 2, flag: '🇱🇰' },
  BDT: { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳', locale: 'bn-BD', decimals: 2, flag: '🇧🇩' },
  NPR: { code: 'NPR', name: 'Nepalese Rupee', symbol: 'Rs', locale: 'ne-NP', decimals: 2, flag: '🇳🇵' },
  JPY: { code: 'JPY', name: 'Japanese Yen', symbol: '¥', locale: 'ja-JP', decimals: 0, flag: '🇯🇵' },
  IDR: { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp', locale: 'id-ID', decimals: 0, flag: '🇮🇩' },
};

class CompanySettingsModel {
  async _getJsonFilePath() {
    const dataDir = path.join(process.cwd(), 'src', 'data');
    try {
      await fs.access(dataDir);
    } catch {
      await fs.mkdir(dataDir, { recursive: true });
    }
    return path.join(dataDir, 'company_settings.json');
  }

  async getCurrencyConfig() {
    try {
      if (db && typeof db.query === 'function') {
        const [rows] = await db.query(
          `SELECT base_currency_code, currency_symbol, currency_locale, decimal_places FROM company_settings LIMIT 1`
        );
        if (rows && rows.length > 0) {
          const row = rows[0];
          const curr = SUPPORTED_CURRENCIES[row.base_currency_code] || SUPPORTED_CURRENCIES.USD;
          return {
            base_currency_code: curr.code,
            currency_symbol: curr.symbol,
            currency_locale: curr.locale,
            decimal_places: curr.decimals,
            name: curr.name,
            flag: curr.flag,
          };
        }
      }
    } catch (err) {
      // Fallback to JSON file if MySQL fails or table doesn't exist
    }

    try {
      const fp = await this._getJsonFilePath();
      const content = await fs.readFile(fp, 'utf-8');
      const data = JSON.parse(content);
      const code = data.base_currency_code && SUPPORTED_CURRENCIES[data.base_currency_code] ? data.base_currency_code : 'USD';
      const curr = SUPPORTED_CURRENCIES[code];
      return {
        base_currency_code: curr.code,
        currency_symbol: curr.symbol,
        currency_locale: curr.locale,
        decimal_places: curr.decimals,
        name: curr.name,
        flag: curr.flag,
      };
    } catch {
      const curr = SUPPORTED_CURRENCIES.USD;
      return {
        base_currency_code: curr.code,
        currency_symbol: curr.symbol,
        currency_locale: curr.locale,
        decimal_places: curr.decimals,
        name: curr.name,
        flag: curr.flag,
      };
    }
  }

  async updateCurrencyConfig(code) {
    const curr = SUPPORTED_CURRENCIES[code] || SUPPORTED_CURRENCIES.USD;
    const config = {
      base_currency_code: curr.code,
      currency_symbol: curr.symbol,
      currency_locale: curr.locale,
      decimal_places: curr.decimals,
    };

    try {
      if (db && typeof db.query === 'function') {
        // Ensure table exists or create
        await db.query(`
          CREATE TABLE IF NOT EXISTS company_settings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            base_currency_code VARCHAR(10) NOT NULL,
            currency_symbol VARCHAR(10) NOT NULL,
            currency_locale VARCHAR(20) NOT NULL,
            decimal_places INT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          )
        `);
        const [rows] = await db.query(`SELECT id FROM company_settings LIMIT 1`);
        if (rows && rows.length > 0) {
          await db.query(`UPDATE company_settings SET ? WHERE id = ?`, [config, rows[0].id]);
        } else {
          await db.query(`INSERT INTO company_settings SET ?`, [config]);
        }
      }
    } catch (err) {
      console.warn('[CompanySettingsModel] DB update error, falling back to JSON:', err.message);
    }

    // Always update JSON file fallback as well
    try {
      const fp = await this._getJsonFilePath();
      await fs.writeFile(fp, JSON.stringify(config, null, 2), 'utf-8');
    } catch (fsErr) {
      console.error('[CompanySettingsModel] Error writing to JSON:', fsErr.message);
    }

    return {
      ...config,
      name: curr.name,
      flag: curr.flag,
    };
  }
}

module.exports = {
  companySettingsModel: new CompanySettingsModel(),
  SUPPORTED_CURRENCIES,
};
