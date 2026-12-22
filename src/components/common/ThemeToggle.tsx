import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
  label?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ 
  className = '', 
  showLabel = false,
  label = 'Dark Mode'
}) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {showLabel && (
        <span className="text-xs sm:text-sm font-semibold text-gray-800 dark:text-gray-200 select-none">
          {label}
        </span>
      )}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={`relative w-12 h-7 rounded-full transition-colors duration-300 flex items-center px-1 shrink-0 border focus:outline-none focus:ring-2 focus:ring-brand ${
          isDark
            ? 'bg-slate-800 border-white/10 shadow-inner'
            : 'bg-slate-200 border-slate-300/80 shadow-inner'
        }`}
      >
        {/* Sliding Dot matching PHP includes/header.php & dashboard/menu.php */}
        <span
          className={`toggle-dot w-5 h-5 rounded-full shadow-md flex items-center justify-center transition-all duration-300 transform ${
            isDark
              ? 'translate-x-5 bg-brand text-white shadow-blue-900/40'
              : 'translate-x-0 bg-white text-[#1D4ED8]'
          }`}
        >
          {isDark ? (
            <Moon className="w-3 h-3 transition-transform duration-300" />
          ) : (
            <Sun className="w-3 h-3 transition-transform duration-300" />
          )}
        </span>
      </button>
    </div>
  );
};
