import { useTheme } from "@/hooks/use-theme";
import { Sun, Moon } from "lucide-react";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();

  return (
    <button
      onClick={toggle}
      className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 ${
        theme === "dark"
          ? "bg-white/10 text-yellow-400 hover:bg-white/15"
          : "bg-black/5 text-gray-700 hover:bg-black/10"
      } ${className || ""}`}
      aria-label={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
    >
      {theme === "dark" ? (
        <Sun className="w-4.5 h-4.5" />
      ) : (
        <Moon className="w-4.5 h-4.5" />
      )}
    </button>
  );
}
