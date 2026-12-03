import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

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
  headingText: string;
  borderColor: string;
  chartColors: ChartColors;
}

interface ThemeContextType {
  theme: Theme;
  currentTheme: string;
  switchTheme: (key: string) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

// 2️⃣ Properly typed themes
const themes: Record<string, Theme> = {
  theme_light: {
    mainBg: "bg-gray-50",
    cardBg: "bg-white",
    navbarBg: "bg-white",
    textPrimary: "text-slate-900", // Darker for visibility
    textSecondary: "text-slate-600",
    textLight: "text-slate-500",
    headingText: "text-slate-900",
    borderColor: "border-slate-200",
    chartColors: {
      orange: "#f59e0b",
      green: "#10b981",
      blue: "#3b82f6",
      red: "#ef4444",
    },
  },
  theme_dark_pro: {
    mainBg: "bg-slate-950", // Deep dark background
    cardBg: "bg-slate-900",      // Dark cards
    navbarBg: "bg-slate-900",
    textPrimary: "text-white", // Light text for dark cards
    textSecondary: "text-slate-400",
    textLight: "text-slate-500",
    headingText: "text-white",
    borderColor: "border-slate-800",
    chartColors: {
      orange: "#fb923c",
      green: "#34d399",
      blue: "#38bdf8",
      red: "#f87171",
    },
  },
};

// 3️⃣ Create a typed context
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// 4️⃣ Provider with correct types
export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState<keyof typeof themes>(() => {
    const saved = localStorage.getItem("vis_theme");
    return (saved && themes[saved]) ? (saved as keyof typeof themes) : "theme_dark_pro";
  });

  const theme = themes[currentTheme];
  const isDark = currentTheme === "theme_dark_pro";

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("vis_theme", currentTheme);
  }, [currentTheme, isDark]);

  const switchTheme = (themeKey: string) => {
    if (themes[themeKey]) setCurrentTheme(themeKey as keyof typeof themes);
  };

  const toggleTheme = () => {
    setCurrentTheme((prev) => (prev === "theme_light" ? "theme_dark_pro" : "theme_light"));
  };

  return (
    <ThemeContext.Provider value={{ theme, currentTheme, switchTheme, toggleTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

// 5️⃣ Hook with type-safe context
// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error("useTheme must be used inside ThemeProvider");

  return context;
};
