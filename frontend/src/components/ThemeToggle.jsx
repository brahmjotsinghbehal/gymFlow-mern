import React from 'react';
import { Icons } from './Icons';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle({ showLabel = false, className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      className={`theme-toggle-btn ${showLabel ? 'has-label' : ''} ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {isDark ? <Icons.Sun size={15} /> : <Icons.Moon size={15} />}
      </span>
      {showLabel && (
        <span className="theme-toggle-label">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
      )}
    </button>
  );
}
