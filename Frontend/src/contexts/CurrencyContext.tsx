import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CurrencyConfig {
  code: string;
  name: string;
  symbol: string;
  locale: string;
  decimals: number;
  flag: string;
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyConfig> = {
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

let activeCurrencySingleton: CurrencyConfig = SUPPORTED_CURRENCIES.USD;

export function formatMoney(amount: number | string | null | undefined, overrideConfig?: CurrencyConfig): string {
  const config = overrideConfig || activeCurrencySingleton;
  if (amount === null || amount === undefined || amount === '') {
    return `${config.symbol} ${new Intl.NumberFormat(config.locale, { minimumFractionDigits: config.decimals, maximumFractionDigits: config.decimals }).format(0)}`;
  }
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount));
  if (isNaN(num)) {
    return `${config.symbol} ${new Intl.NumberFormat(config.locale, { minimumFractionDigits: config.decimals, maximumFractionDigits: config.decimals }).format(0)}`;
  }

  let formattedNumber = '';
  try {
    formattedNumber = new Intl.NumberFormat(config.locale, {
      minimumFractionDigits: config.decimals,
      maximumFractionDigits: config.decimals,
    }).format(num);
  } catch (e) {
    formattedNumber = num.toFixed(config.decimals);
  }

  return `${config.symbol} ${formattedNumber}`;
}

export const formatCurrency = formatMoney;

export function getActiveCurrency(): CurrencyConfig {
  return activeCurrencySingleton;
}

interface CurrencyContextType {
  currency: CurrencyConfig;
  currencyCode: string;
  setCurrency: (code: string) => void;
  formatMoney: (amount: number | string | null | undefined) => string;
  formatCurrency: (amount: number | string | null | undefined) => string;
  supportedCurrencies: typeof SUPPORTED_CURRENCIES;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currencyCode, setCurrencyCodeState] = useState<string>(() => {
    const saved = localStorage.getItem('app_base_currency');
    return saved && SUPPORTED_CURRENCIES[saved] ? saved : 'USD';
  });

  const currency = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.USD;

  // Keep singleton updated synchronously
  activeCurrencySingleton = currency;

  useEffect(() => {
    // Sync with backend on mount
    fetch(`${API_BASE_URL}/settings/currency`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch settings');
        return res.json();
      })
      .then((data) => {
        if (data && data.base_currency_code && SUPPORTED_CURRENCIES[data.base_currency_code]) {
          const code = data.base_currency_code;
          setCurrencyCodeState(code);
          localStorage.setItem('app_base_currency', code);
          activeCurrencySingleton = SUPPORTED_CURRENCIES[code];
        }
      })
      .catch((err) => {
        console.warn('Could not sync currency settings with backend, using local state:', err.message);
      });
  }, []);

  const setCurrency = (code: string) => {
    if (!SUPPORTED_CURRENCIES[code]) return;
    setCurrencyCodeState(code);
    localStorage.setItem('app_base_currency', code);
    activeCurrencySingleton = SUPPORTED_CURRENCIES[code];

    // Async sync to backend
    fetch(`${API_BASE_URL}/settings/currency`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base_currency_code: code }),
    }).catch((err) => console.warn('Failed to update backend currency setting:', err.message));
  };

  const moneyFormatter = (amount: number | string | null | undefined) => formatMoney(amount, currency);

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        currencyCode,
        setCurrency,
        formatMoney: moneyFormatter,
        formatCurrency: moneyFormatter,
        supportedCurrencies: SUPPORTED_CURRENCIES,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = (): CurrencyContextType => {
  const context = useContext(CurrencyContext);
  if (!context) {
    // Fallback if component is rendered outside provider
    return {
      currency: activeCurrencySingleton,
      currencyCode: activeCurrencySingleton.code,
      setCurrency: (code: string) => {
        if (SUPPORTED_CURRENCIES[code]) {
          activeCurrencySingleton = SUPPORTED_CURRENCIES[code];
          localStorage.setItem('app_base_currency', code);
        }
      },
      formatMoney: (amount) => formatMoney(amount, activeCurrencySingleton),
      formatCurrency: (amount) => formatMoney(amount, activeCurrencySingleton),
      supportedCurrencies: SUPPORTED_CURRENCIES,
    };
  }
  return context;
};
