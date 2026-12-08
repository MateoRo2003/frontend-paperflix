'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight } from 'lucide-react';
import { useStage } from '@/contexts/StageContext';
import { SUPER_TOOL_CARDS, SUPER_TOOL_COLORS } from '@/lib/super-herramientas-cards';

interface SuperToolsBundle {
  css: string;
  js: string;
  px: string;
  sonidos: string;
  tools: string;
  vistas: string[];
}

// Module-level cache so the local bundle is fetched once per session
let cachedBundle: SuperToolsBundle | null = null;
let bundlePromise: Promise<SuperToolsBundle> | null = null;

function loadBundle(): Promise<SuperToolsBundle> {
  if (cachedBundle) return Promise.resolve(cachedBundle);
  if (!bundlePromise) {
    bundlePromise = fetch('/super-herramientas-bundle.json')
      .then((r) => {
        if (!r.ok) throw new Error('No se pudo cargar Súper herramientas');
        return r.json() as Promise<SuperToolsBundle>;
      })
      .then((data) => {
        cachedBundle = data;
        return data;
      })
      .catch((err) => {
        bundlePromise = null;
        throw err;
      });
  }
  return bundlePromise;
}

export default function SuperHerramientasPage() {
  const { isStage, theme, portalContainer } = useStage();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  const [frameVisible, setFrameVisible] = useState(false);
  const [loadingIdx, setLoadingIdx] = useState<number | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Preload local bundle silently once the user enters /super-herramientas
  useEffect(() => {
    loadBundle().catch(() => {});
  }, []);

  const closeTool = useCallback((immediate = false) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (immediate) {
      setFrameVisible(false);
      setActiveIndex(null);
      setSrcDoc(null);
      return;
    }
    setFrameVisible(false);
    closeTimerRef.current = setTimeout(() => {
      setActiveIndex(null);
      setSrcDoc(null);
      closeTimerRef.current = null;
    }, 200);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTool();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, closeTool]);

  const openTool = useCallback(async (idx: number) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setLoadingIdx(idx);
    try {
      const H = await loadBundle();
      const rawVista = H.vistas[idx];
      if (!rawVista) return;

      const vista = rawVista.replace(/<!--S:(\w+)-->/g, (_, key: string) => {
        if (key === 'sonidos') return H.sonidos || '';
        if (key === 'tools') return H.tools || '';
        return '';
      });

      const iframeTheme = theme === 'claro' ? 'light' : 'violet';
      const doc =
        `<!doctype html><html lang="es" class="${iframeTheme}"><head><meta charset="utf-8">` +
        `<style>${H.css}</style>${H.px}</head>` +
        `<body class="font-sans antialiased wv-body">` +
        `<div id="wv-stage" data-ruta="/super-herramientas/${idx + 1}" data-offline data-herramienta>${vista}</div>` +
        `${H.js}</body></html>`;

      setFrameVisible(false);
      setActiveIndex(idx);
      setSrcDoc(doc);
    } catch {
      // ignore load failure
    } finally {
      setLoadingIdx(null);
    }
  }, [theme]);

  const handleFrameLoad = useCallback(() => {
    const f = iframeRef.current;
    if (!f) return;
    try {
      const doc = f.contentDocument;
      if (doc) {
        doc.addEventListener('click', (e) => {
          const target = e.target as Element | null;
          const btn = target?.closest('button, [role="button"]');
          if (!btn) return;
          const label = (
            btn.getAttribute('aria-label') ||
            btn.getAttribute('title') ||
            btn.textContent ||
            ''
          ).replace(/\s+/g, ' ').trim();
          if (/^Volver a Súper herramientas/i.test(label)) {
            closeTool();
          }
        });
      }
    } catch {
      // same-origin srcdoc should always be accessible
    }
    requestAnimationFrame(() => setFrameVisible(true));
  }, [closeTool]);

  const activeCard = activeIndex !== null ? SUPER_TOOL_CARDS[activeIndex] : null;

  const toolOverlay =
    activeIndex !== null && srcDoc
      ? createPortal(
          <iframe
            ref={iframeRef}
            key={`tool-${activeIndex}`}
            className={isStage ? `wv-tool-frame${frameVisible ? ' on' : ''}` : 'fixed inset-0 z-[9999] w-full h-full border-0'}
            style={!isStage ? { background: 'var(--bg-dark)', opacity: frameVisible ? 1 : 0, transition: 'opacity 0.2s ease' } : undefined}
            title={activeCard?.t || 'Súper herramienta'}
            allow="microphone *; autoplay *"
            srcDoc={srcDoc}
            onLoad={handleFrameLoad}
          />,
          isStage ? (portalContainer || document.body) : document.body,
        )
      : null;

  // ── v11 Desktop / WebView Súper herramientas (4 x 2 grid) ──
  if (isStage) {
    return (
      <>
        <h1 className="wv-herr-titulo">
          Súper <b>herramientas</b>
        </h1>
        <div className="wv-tools">
          {SUPER_TOOL_CARDS.map((c, i) => (
            <button
              key={c.n}
              type="button"
              className="wv-tc"
              aria-label={`Abrir ${c.n}`}
              disabled={loadingIdx === i}
              style={{ '--c': SUPER_TOOL_COLORS[c.c] } as CSSProperties}
              onClick={() => openTool(i)}
            >
              <span className="wv-tc-glow" />
              <span dangerouslySetInnerHTML={{ __html: c.art }} style={{ display: 'contents' }} />
              <span className="wv-tc-ic" dangerouslySetInnerHTML={{ __html: c.ic }} />
              <span className="wv-tc-go">
                <ArrowUpRight size={17} />
              </span>
              <b>{c.t}</b>
              <p>{c.d}</p>
            </button>
          ))}
        </div>
        {toolOverlay}
      </>
    );
  }

  // ── Mobile (< 768px) fallback grid ──
  return (
    <div className="flex flex-col flex-1 p-4 gap-4">
      <h1 className="text-2xl font-bold text-white">Súper herramientas</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SUPER_TOOL_CARDS.map((c, i) => {
          const accent = SUPER_TOOL_COLORS[c.c];
          return (
            <button
              key={c.n}
              type="button"
              onClick={() => openTool(i)}
              className="relative overflow-hidden text-left rounded-2xl p-4 flex flex-col gap-2 transition-transform active:scale-[0.98]"
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex items-center justify-center rounded-xl"
                  style={{ width: 42, height: 42, background: `${accent}22`, color: accent }}
                  dangerouslySetInnerHTML={{ __html: c.ic }}
                />
                <ArrowUpRight size={18} style={{ color: 'var(--muted)' }} />
              </div>
              <div className="font-bold text-base text-white">{c.t}</div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                {c.d}
              </p>
            </button>
          );
        })}
      </div>
      {toolOverlay}
    </div>
  );
}
