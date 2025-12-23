import { createContext, useContext, useState, type ReactNode } from "react";

// 1️⃣ Type definitions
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
}

interface ThemeContextType {
  theme: Theme;
  currentTheme: string;
  switchTheme: (key: string) => void;
}

// 2️⃣ Properly typed themes
const themes: Record<string, Theme> = {
  theme_1: {
    mainBg: "bg-gray-200",
    cardBg: "bg-gray-50",
    navbarBg: "bg-gray-900",
    textPrimary: "text-gray-700",
    textSecondary: "text-gray-600",
    textLight: "text-gray-400",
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
    chartColors: {
      orange: "#f97316",
      green: "#059669",
      blue: "#06b6d4",
      red: "#dc2626",
    },
  },
};

// 3️⃣ Create a typed context
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// 4️⃣ Provider with correct types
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

// 5️⃣ Hook with type-safe context
export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error("useTheme must be used inside ThemeProvider");

  return context;
};
