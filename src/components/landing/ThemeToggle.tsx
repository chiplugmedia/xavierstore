import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

export const ThemeToggle: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative inline-flex h-7 w-12 items-center rounded-full border border-brand/30 dark:border-brand/40 bg-brand/10 dark:bg-brand/15 p-0.5 transition-colors duration-300 cursor-pointer shrink-0"
    >
      <span
        className={`inline-flex h-5.5 w-5.5 items-center justify-center rounded-full shadow-sm transition-transform duration-300 ${
          isDark
            ? 'translate-x-5 bg-brand text-white'
            : 'translate-x-0 bg-brand text-white'
        }`}
      >
        {isDark ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
      </span>
    </button>
  );
};

export default ThemeToggle;
