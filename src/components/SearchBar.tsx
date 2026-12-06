'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import VirtualKeyboard from './VirtualKeyboard';
import { useStage } from '@/contexts/StageContext';

interface Props {
  onSearch: (q: string) => void;
  placeholder?: string;
  /** Controlled value (optional — syncs with external reset buttons) */
  value?: string;
  /** Optional result count pill shown inside v8 search bar */
  count?: number | null;
  /** Notifies parent when virtual keyboard opens/closes */
  onOpenChange?: (open: boolean) => void;
}

export default function SearchBar({
  onSearch,
  placeholder = 'Buscar recursos...',
  value: controlledValue,
  count = null,
  onOpenChange,
}: Props) {
  const { isStage, pushKeyboardMini, popKeyboardMini } = useStage();
  const [internalValue, setInternalValue] = useState(controlledValue ?? '');
  const [showKeyboard, setShowKeyboard]   = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const value = controlledValue !== undefined ? controlledValue : internalValue;

  const handle = useCallback((v: string) => {
    setInternalValue(v);
    onSearch(v);
  }, [onSearch]);

  const openKeyboard = useCallback(() => {
    if (!showKeyboard) {
      if (isStage) pushKeyboardMini();
      setShowKeyboard(true);
      onOpenChange?.(true);
    }
  }, [showKeyboard, isStage, pushKeyboardMini, onOpenChange]);

  const closeKeyboard = useCallback(() => {
    if (showKeyboard) {
      setShowKeyboard(false);
      if (isStage) popKeyboardMini();
      onOpenChange?.(false);
      inputRef.current?.blur();
    }
  }, [showKeyboard, isStage, popKeyboardMini, onOpenChange]);

  // Ensure sidebar mini state is restored if unmounted while keyboard is open
  useEffect(() => {
    return () => {
      if (showKeyboard && isStage) {
        popKeyboardMini();
      }
    };
  }, [showKeyboard, isStage, popKeyboardMini]);

  // ── v8 Desktop / WebView search pill button ──
  if (isStage) {
    return (
      <>
        <button
          type="button"
          className={`wv-buscar${showKeyboard ? ' foco' : ''}`}
          onClick={openKeyboard}
        >
          <Search size={16} />
          {value ? (
            <span className="wv-buscar-val">{value}</span>
          ) : (
            <span className="wv-buscar-ph">{placeholder}</span>
          )}
          {value && count !== null && count !== undefined && (
            <span className="wv-cuenta">{count}</span>
          )}
          {value && (
            <span
              className="wv-limpiar"
              role="button"
              aria-label="Limpiar búsqueda"
              onClick={(e) => {
                e.stopPropagation();
                handle('');
                closeKeyboard();
              }}
            >
              <X size={14} />
            </span>
          )}
        </button>

        {showKeyboard && (
          <VirtualKeyboard
            value={value}
            onChange={handle}
            onClose={closeKeyboard}
            placeholder={placeholder}
            mode="search"
          />
        )}
      </>
    );
  }

  // ── Legacy SearchBar (mobile) ──
  return (
    <div className="relative w-full">
      <Search size={22} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => handle(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-12 pr-12 py-3 rounded-xl text-base outline-none transition-all"
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          color: 'var(--text)',
        }}
        onFocus={(e) => {
          e.target.style.borderColor = 'var(--purple)';
          setShowKeyboard(true);
        }}
        onBlur={(e) => {
          e.target.style.borderColor = 'var(--border)';
        }}
        readOnly
      />
      {value && (
        <button
          onPointerDown={(e) => { e.preventDefault(); handle(''); }}
          className="absolute right-4 top-1/2 -translate-y-1/2 hover:text-white"
          style={{ color: 'var(--muted)' }}
        >
          <X size={18} />
        </button>
      )}
      {showKeyboard && (
        <VirtualKeyboard
          value={value}
          onChange={handle}
          onClose={() => {
            setShowKeyboard(false);
            inputRef.current?.blur();
          }}
          placeholder={placeholder}
        />
      )}
    </div>
  );
}
