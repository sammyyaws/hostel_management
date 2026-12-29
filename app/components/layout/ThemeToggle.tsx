"use client";

import { FaMoon, FaSun } from "react-icons/fa";
import { toggleTheme } from "@/lib/themeMode";

/** CSS shows the right icon, so the server and browser always agree. */
export default function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark mode"
      title="Switch between light and dark mode"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg text-on-surface-variant hover:bg-surface-container"
    >
      <FaMoon className="dark:hidden" aria-hidden />
      <FaSun className="hidden dark:block" aria-hidden />
    </button>
  );
}
