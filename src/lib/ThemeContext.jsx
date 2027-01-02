import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { THEME, themeStore } from "@/lib/theme";

const ThemeContext = createContext(null);

/**
 * Reads the persisted preference after mount so the server HTML and the first
 * client render always agree (the boot script has already set the class).
 */
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(THEME.LIGHT);

  useEffect(() => {
    setThemeState(themeStore.init());
  }, []);

  const setTheme = useCallback((next) => {
    setThemeState(themeStore.set(next));
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState(themeStore.toggle());
  }, []);

  const value = useMemo(
    () => ({ theme, isDark: theme === THEME.DARK, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}