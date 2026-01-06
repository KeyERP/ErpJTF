import { createContext, useContext, useState, type ReactNode } from "react";

// Enhanced types with CustomerTable UI properties
interface ChartColors {
  orange: string;
  green: string;
  blue: string;
  red: string;
}

interface Theme {
  mainBg: string;
  cardBg: string;
  navbarBg: string;
  textPrimary: string;
  textSecondary: string;
  textLight: string;
  chartColors: ChartColors;
  // New: For CustomerTable design (table, controls, form)
  tableBg: string;          // e.g., "bg-white"
  tableBorder: string;      // e.g., "border-gray-200"
  controlBg: string;        // e.g., "bg-white" for top/bottom panels
  buttonPrimary: string;    // e.g., "bg-blue-600 text-white hover:bg-blue-700"
  buttonSecondary: string;  // e.g., "bg-gray-500 text-white hover:bg-gray-600"
  formInput: string;        // e.g., "border-gray-300 focus:ring-blue-500"
  modalBg: string;          // e.g., "bg-white"
  errorColor: string;       // e.g., "text-red-500"
}

interface ThemeContextType {
  theme: Theme;
  currentTheme: string;
  switchTheme: (key: string) => void;
}

// Updated themes with new UI properties
const themes: Record<string, Theme> = {
  theme_1: {
    mainBg: "bg-gray-200",
    cardBg: "bg-gray-50",
    navbarBg: "bg-gray-900",
    textPrimary: "text-gray-700",
    textSecondary: "text-gray-600",
    textLight: "text-gray-400",
    tableBg: "bg-white",
    tableBorder: "border-gray-200",
    controlBg: "bg-white",
    buttonPrimary: "bg-blue-600 text-white hover:bg-blue-700",
    buttonSecondary: "bg-gray-500 text-white hover:bg-gray-600",
    formInput: "border-gray-300 focus:ring-blue-500 dark:border-gray-600 dark:focus:ring-blue-400",
    modalBg: "bg-white",
    errorColor: "text-red-500",
    chartColors: {
      orange: "#d97706",
      green: "#059669",
      blue: "#1d4ed8",
      red: "#dc2626",
    },
  },
  theme_2: {
    mainBg: "bg-blue-50",
    cardBg: "bg-white",
    navbarBg: "bg-blue-900",
    textPrimary: "text-blue-800",
    textSecondary: "text-blue-700",
    textLight: "text-blue-400",
    tableBg: "bg-white",
    tableBorder: "border-blue-200",
    controlBg: "bg-white",
    buttonPrimary: "bg-blue-600 text-white hover:bg-blue-700",
    buttonSecondary: "bg-blue-500 text-white hover:bg-blue-600",
    formInput: "border-blue-300 focus:ring-blue-500 dark:border-blue-600 dark:focus:ring-blue-400",
    modalBg: "bg-white",
    errorColor: "text-red-500",
    chartColors: {
      orange: "#f59e0b",
      green: "#10b981",
      blue: "#3b82f6",
      red: "#ef4444",
    },
  },
  theme_3: {
    mainBg: "bg-green-50",
    cardBg: "bg-white",
    navbarBg: "bg-green-900",
    textPrimary: "text-green-800",
    textSecondary: "text-green-700",
    textLight: "text-green-400",
    tableBg: "bg-white",
    tableBorder: "border-green-200",
    controlBg: "bg-white",
    buttonPrimary: "bg-green-600 text-white hover:bg-green-700",
    buttonSecondary: "bg-green-500 text-white hover:bg-green-600",
    formInput: "border-green-300 focus:ring-green-500 dark:border-green-600 dark:focus:ring-green-400",
    modalBg: "bg-white",
    errorColor: "text-red-500",
    chartColors: {
      orange: "#f97316",
      green: "#059669",
      blue: "#06b6d4",
      red: "#dc2626",
    },
  },
  // Dark mode variant (added for completeness)
  dark: {
    mainBg: "bg-gray-900",
    cardBg: "bg-gray-800",
    navbarBg: "bg-gray-950",
    textPrimary: "text-gray-100",
    textSecondary: "text-gray-400",
    textLight: "text-gray-500",
    tableBg: "bg-gray-800",
    tableBorder: "border-gray-700",
    controlBg: "bg-gray-800",
    buttonPrimary: "bg-blue-800 text-white hover:bg-blue-900",
    buttonSecondary: "bg-gray-600 text-white hover:bg-gray-700",
    formInput: "border-gray-600 focus:ring-blue-500 dark:border-gray-400 dark:focus:ring-blue-400",
    modalBg: "bg-gray-800",
    errorColor: "text-red-400",
    chartColors: {
      orange: "#fb923c",
      green: "#34d399",
      blue: "#60a5fa",
      red: "#f87171",
    },
  },
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState<keyof typeof themes>("theme_1");

  const theme = themes[currentTheme];

  const switchTheme = (themeKey: keyof typeof themes): void => {
    if (themes[themeKey]) setCurrentTheme(themeKey);
  };

  return (
    <ThemeContext.Provider value={{ theme, currentTheme, switchTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error("useTheme must be used inside ThemeProvider");

  return context;
};