'use client';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Resource, Subject } from '@/types';
import { X, ExternalLink, BookOpen, User, Eye } from 'lucide-react';
import { trackView } from '@/lib/api';
import { useAppSettings } from '@/contexts/SettingsContext';
import { useStage } from '@/contexts/StageContext';
import {
  buildFallbackThumbSrc,
  formatMiles,
  getCourseMeta,
  getPrimaryActivityType,
  getTipoColorVar,
  isProxiableUrl,
  resolveImgUrl,
} from '@/lib/v8-helpers';

function isProxiable(url: string): boolean {
  try { return new URL(url).protocol === 'https:'; }
  catch { return false; }
}

interface ResourceModalProps {
  resource: Resource;
  onClose: () => void;
  subjectOverride?: Subject;
}

export default function ResourceModal({ resource, onClose, subjectOverride }: ResourceModalProps) {
  const { showViews } = useAppSettings();
  const { isStage, theme, portalContainer } = useStage();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    if (!isStage) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      if (!isStage) {
        document.body.style.overflow = '';
      }
    };
  }, [isStage, onClose]);

  const imgSrc = resolveImgUrl(resource.imageUrl);
  const subj = subjectOverride || resource.subject;
  const fallbackSrc = useMemo(
    () => buildFallbackThumbSrc(subj?.slug, subj?.color, resource.id * 13, theme === 'claro', 760, 350),
    [subj?.slug, subj?.color, resource.id, theme],
  );

  // ── v11 Desktop / WebView Resource Modal (760px WebP detail image) ──────
  if (isStage) {
    const primaryType = getPrimaryActivityType(resource.activityType);
    const tipoColor = getTipoColorVar(resource.activityType);
    const subtitleParts: string[] = [];
    if (subj?.name) subtitleParts.push(subj.name);
    if (resource.course) subtitleParts.push(getCourseMeta(resource.course).long);
    else if (resource.unit?.name) subtitleParts.push(resource.unit.name);
    const hasRealImg = !!imgSrc && !imgFailed;
    const useNextOpt = hasRealImg && isProxiableUrl(imgSrc);

    return createPortal(
      <div
        className="wv-capa anim"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="wv-modal"
          role="dialog"
          aria-label={resource.title}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="wv-modal-top">
            <div>
              <h2>{resource.title}</h2>
              {subtitleParts.length > 0 && <p>{subtitleParts.join(' › ')}</p>}
            </div>
            <button
              type="button"
              className="wv-cerrar"
              onClick={onClose}
              aria-label="Cerrar"
            >
              <X size={18} />
            </button>
          </div>

          <div className="wv-modal-cuerpo">
            <div className="wv-det">
              {hasRealImg ? (
                useNextOpt ? (
                  <Image
                    src={imgSrc!}
                    alt=""
                    width={760}
                    height={350}
                    sizes="760px"
                    quality={80}
                    draggable={false}
                    className="wv-det-img"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={imgSrc!}
                    alt=""
                    width={760}
                    height={350}
                    decoding="async"
                    draggable={false}
                    className="wv-det-img"
                    onError={() => setImgFailed(true)}
                  />
                )
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fallbackSrc}
                  alt=""
                  width={760}
                  height={350}
                  decoding="async"
                  draggable={false}
                  className="wv-det-img"
                />
              )}

              <div className="wv-det-txt">
                {resource.description && <p>{resource.description}</p>}
                <div className="wv-meta">
                  {primaryType && (
                    <span
                      className="wv-meta-tipo"
                      style={{ '--c': tipoColor } as CSSProperties}
                    >
                      <i />
                      {primaryType}
                    </span>
                  )}
                  {resource.author && (
                    <span>
                      <User size={14} />
                      {resource.author}
                    </span>
                  )}
                  {showViews && resource.views > 0 && (
                    <span>
                      <Eye size={14} />
                      {formatMiles(resource.views)} vistas
                    </span>
                  )}
                  {resource.oaCode && (
                    <span className="wv-oa">{resource.oaCode}</span>
                  )}
                </div>
              </div>
            </div>

            {resource.oaDescription && (
              <div className="wv-oa-caja">
                <small>
                  Objetivo de aprendizaje
                  {resource.oaCode ? ` · ${resource.oaCode}` : ''}
                </small>
                <p>{resource.oaDescription}</p>
              </div>
            )}
          </div>

          <div className="wv-modal-pie">
            <button type="button" className="wv-btn wv-btn-txt" onClick={onClose}>
              Cerrar
            </button>
            {resource.linkUrl && (
              <a
                href={resource.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-a="abrirRecurso"
                className="wv-btn wv-btn-pri"
                onClick={() => trackView(resource.id).catch(() => {})}
              >
                <ExternalLink size={22} />
                Abrir recurso
              </a>
            )}
          </div>
        </div>
      </div>,
      portalContainer || document.body,
    );
  }

  // ── Legacy ResourceModal (mobile) ────────────────────────────────────────
  const hasImage = !!imgSrc;
  const useNextImg = hasImage && isProxiable(imgSrc!);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-5 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex-1 pr-4">
            <h2 className="text-base font-bold text-white leading-tight">{resource.title}</h2>
            {resource.subject && (
              <span className="text-xs mt-1 inline-block" style={{ color: 'var(--muted)' }}>
                {resource.subject.name}
                {resource.unit && ` › ${resource.unit.name}`}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center rounded-xl transition-colors hover:bg-white/10 shrink-0"
            style={{ color: 'var(--muted)', width: 44, height: 44 }}
          >
            <X size={20} />
          </button>
        </div>

        <div>
          {hasImage && (
            <div className="relative w-full" style={{ paddingBottom: '24%', background: 'var(--sidebar)' }}>
              {useNextImg ? (
                <Image src={imgSrc!} alt={resource.title} fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" priority />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={imgSrc!} alt={resource.title} className="absolute inset-0 w-full h-full object-cover" />
              )}
              <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, transparent 50%, var(--card) 100%)' }} />
            </div>
          )}

          <div className="px-4 py-3 space-y-2">
            {resource.description && (
              <p className="text-xs leading-snug" style={{ color: 'var(--text)' }}>
                {resource.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--muted)' }}>
              {resource.author && (
                <div className="flex items-center gap-1.5">
                  <User size={14} />
                  <span>{resource.author}</span>
                </div>
              )}
              {resource.course && (
                <div className="flex items-center gap-1.5">
                  <BookOpen size={14} />
                  <span>{resource.course.trim()}</span>
                </div>
              )}
              {showViews && resource.views > 0 && (
                <div className="flex items-center gap-1.5">
                  <Eye size={14} />
                  <span>{resource.views} vistas</span>
                </div>
              )}
              {resource.activityType && (
                <span>Tipo: <span className="text-white">{resource.activityType}</span></span>
              )}
              {resource.oaCode && (
                <span className="font-mono text-xs px-2 py-0.5 rounded-lg" style={{ background: 'rgba(245,197,24,0.15)', color: 'var(--accent)' }}>
                  {resource.oaCode}
                </span>
              )}
            </div>

            {resource.oaDescription && (
              <div className="rounded-lg px-3 py-2" style={{ background: 'rgba(124,58,237,0.12)' }}>
                <p className="text-xs font-semibold mb-0.5" style={{ color: '#c4b5fd' }}>Objetivo de Aprendizaje</p>
                <p className="text-xs leading-snug" style={{ color: 'var(--muted)' }}>{resource.oaDescription}</p>
              </div>
            )}

            {resource.linkUrl && (
              <a
                href={resource.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackView(resource.id).catch(() => {})}
                className="flex items-center justify-center gap-2 w-full rounded-xl font-bold text-xl transition-all hover:opacity-90 active:scale-95"
                style={{ background: 'var(--accent)', color: '#1e0d38', height: 64, marginBottom: 4 }}
              >
                <ExternalLink size={20} />
                Abrir Recurso
              </a>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
