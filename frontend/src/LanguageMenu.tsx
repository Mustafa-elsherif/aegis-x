import { useState, useRef, useEffect, useCallback } from "react";
import { type Strings, type Lang } from "./i18n";

interface LanguageMenuProps {
  lang: Lang;
  onChange: (lang: Lang) => void;
  t: Strings;
}

const LANGUAGES: { code: Lang; name: string }[] = [
  { code: "ar", name: "العربية" },
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "it", name: "Italiano" },
];

const STORAGE_KEY = "aegis-x-language";

export function LanguageMenu({ lang, onChange, t }: LanguageMenuProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const focusedIndex = useRef(-1);

  // Load persisted language on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as Lang | null;
      if (stored && LANGUAGES.some((l) => l.code === stored)) {
        onChange(stored);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [onChange]);

  // Persist language change
  const handleSelect = useCallback(
    (newLang: Lang) => {
      try {
        localStorage.setItem(STORAGE_KEY, newLang);
      } catch {
        // Ignore localStorage errors
      }
      onChange(newLang);
      setOpen(false);
      buttonRef.current?.focus();
    },
    [onChange]
  );

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const items = LANGUAGES.length;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setOpen(true);
          focusedIndex.current = (focusedIndex.current + 1) % items;
          break;
        case "ArrowUp":
          e.preventDefault();
          setOpen(true);
          focusedIndex.current = (focusedIndex.current - 1 + items) % items;
          break;
        case "Enter":
        case " ":
          if (open && focusedIndex.current >= 0) {
            e.preventDefault();
            handleSelect(LANGUAGES[focusedIndex.current].code);
          } else {
            setOpen((prev) => !prev);
          }
          break;
        case "Escape":
          setOpen(false);
          focusedIndex.current = -1;
          break;
        case "Tab":
          setOpen(false);
          focusedIndex.current = -1;
          break;
        case "Home":
          e.preventDefault();
          focusedIndex.current = 0;
          break;
        case "End":
          e.preventDefault();
          focusedIndex.current = items - 1;
          break;
      }
    },
    [open, handleSelect]
  );

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node) &&
        listRef.current &&
        !listRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        focusedIndex.current = -1;
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reset focus index when opening
  useEffect(() => {
    if (open) {
      focusedIndex.current = LANGUAGES.findIndex((l) => l.code === lang);
      if (focusedIndex.current === -1) focusedIndex.current = 0;
    } else {
      focusedIndex.current = -1;
    }
  }, [open, lang]);

  const currentLang = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <div className="language-menu" role="menu">
      <button
        ref={buttonRef}
        type="button"
        className="language-menu-button quiet"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.language}
        lang={lang}
      >
        <span className="language-menu-label">{currentLang.name}</span>
        <span className="language-menu-chevron" aria-hidden="true">
          {open ? "▲" : "▼"}
        </span>
      </button>
      {open && (
        <ul
          ref={listRef}
          className="language-menu-list"
          role="listbox"
          aria-label={t.language}
          onKeyDown={handleKeyDown}
        >
          {LANGUAGES.map((l, i) => (
            <li
              key={l.code}
              role="option"
              aria-selected={l.code === lang}
              className={`language-menu-item ${l.code === lang ? "selected" : ""} ${
                i === focusedIndex.current ? "focused" : ""
              }`}
              onClick={() => handleSelect(l.code)}
              onMouseEnter={() => (focusedIndex.current = i)}
            >
              {l.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}