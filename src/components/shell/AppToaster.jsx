import { Toaster } from "@/components/ui/sonner";
import { useTheme } from "@/lib/ThemeContext";

/** Toasts follow the app's theme toggle rather than the system preference. */
export default function AppToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} />;
}