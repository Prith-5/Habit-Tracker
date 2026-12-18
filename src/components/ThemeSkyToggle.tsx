// src/components/ThemeSkyToggle.tsx
"use client";

import { useEffect } from "react";

type Theme = "light" | "dark";

const STORAGE_KEY = "garden-theme";

function resolveCurrentTheme(): Theme {
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

interface ThemeSkyToggleProps {
  variant?: "sky" | "compact";
  className?: string;
}

export function ThemeSkyToggle({
  variant = "sky",
  className = "",
}: ThemeSkyToggleProps) {
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        applyTheme(saved);
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
  }, []);

  function handleToggle() {
    const next: Theme = resolveCurrentTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title="Toggle light and dark mode"
        aria-label="Toggle light and dark mode"
        className={`flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/80 text-[var(--text)] backdrop-blur-md transition hover:border-[var(--accent)]/60 hover:bg-[var(--surface)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
      >
        {/* Sun icon in light mode */}
        <svg
          viewBox="0 0 24 24"
          className="theme-show-light h-4 w-4 text-amber-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="4" fill="currentColor" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>

        {/* Moon icon in dark mode */}
        <svg
          viewBox="0 0 24 24"
          className="theme-show-dark h-4 w-4 text-emerald-200"
          fill="currentColor"
        >
          <path d="M15.5 4.2A7.8 7.8 0 1 0 19.8 15.6 6.3 6.3 0 1 1 15.5 4.2Z" />
        </svg>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title="Switch between day and night mode"
      aria-label="Switch between day and night mode"
      className={`group relative flex h-16 w-16 cursor-pointer items-center justify-center rounded-full transition-transform duration-300 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
    >
      {/* Daylight Sun (shown in light mode — click for dark mode) */}
      <span className="theme-show-light relative flex h-14 w-14 items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full opacity-75 transition-opacity group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(circle, rgba(254,240,138,0.9) 0%, rgba(250,204,21,0.35) 55%, transparent 75%)",
          }}
        />
        <svg
          viewBox="0 0 64 64"
          className="relative h-12 w-12 text-amber-400 drop-shadow-xs"
          fill="none"
        >
          <circle cx="32" cy="32" r="12" fill="currentColor" />
          <g
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.9"
          >
            <path d="M32 9v6M32 49v6M9 32h6M49 32h6M15.7 15.7l4.2 4.2M44.1 44.1l4.2 4.2M48.3 15.7l-4.2 4.2M19.9 44.1l-4.2 4.2" />
          </g>
        </svg>
      </span>

      {/* Twilight Moon (shown in dark mode — click for light mode) */}
      <span className="theme-show-dark relative flex h-14 w-14 items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(circle, rgba(167,243,208,0.22) 0%, transparent 70%)",
          }}
        />
        <svg
          viewBox="0 0 64 64"
          className="relative h-14 w-14 text-emerald-100/85 transition-colors group-hover:text-emerald-100"
          fill="none"
        >
          <path
            d="M38.5 14.5A18 18 0 1 0 50.5 41.2 14.5 14.5 0 1 1 38.5 14.5Z"
            fill="currentColor"
          />
          <circle cx="14" cy="18" r="1.5" fill="currentColor" opacity="0.75" />
          <circle cx="52" cy="16" r="1.2" fill="currentColor" opacity="0.6" />
          <circle cx="56" cy="30" r="1.4" fill="currentColor" opacity="0.7" />
        </svg>
      </span>
    </button>
  );
}