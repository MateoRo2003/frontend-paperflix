'use client';
import Image from 'next/image';
import { useState, useMemo, type CSSProperties } from 'react';
import { Resource, Subject } from '@/types';
import { ExternalLink, Eye, ImageOff } from 'lucide-react';
import { useAppSettings } from '@/contexts/SettingsContext';
import { useStage } from '@/contexts/StageContext';
import { SubjectIcon } from '@/components/SubjectIcon';
import {
  buildFallbackThumbSrc,
  formatMiles,
  getPrimaryActivityType,
  getTipoColorVar,
  highlightQuery,
  isProxiableUrl,
  resolveImgUrl,
} from '@/lib/v8-helpers';

const ACTIVITY_COLORS: Record<string, string> = {
  'Introductoria':   '#3b82f6',
  'De desarrollo':   '#10b981',
  'De cierre':       '#f59e0b',
  'Herramienta':     '#8b5cf6',
};

interface ResourceCardProps {
  resource: Resource;
  onClick?: () => void;
  compact?: boolean;
  /** 'home' shows subject pill; 'subject' shows activityType pill + views */
  variant?: 'home' | 'subject';
  /** Optional search query to highlight in title */
  highlight?: string;
  /** Optional full Subject record (with icon/color/slug) for badge + fallback thumb */
  subjectOverride?: Subject;
}

export default function ResourceCard({
  resource,
  onClick,
  compact = false,
  variant = 'subject',
  highlight,
  subjectOverride,
}: ResourceCardProps) {
  const { showViews } = useAppSettings();
  const { isStage, theme } = useStage();
  const [imgFailed, setImgFailed] = useState(false);

  const imgSrc = resolveImgUrl(resource.imageUrl);
  const subj = subjectOverride || resource.subject;
  const fallbackSrc = useMemo(
    () => buildFallbackThumbSrc(subj?.slug, subj?.color, resource.id * 13, theme === 'claro', 400, 184),
    [subj?.slug, subj?.color, resource.id, theme],
  );

  // ── v11 Card (compact landscape 124px thumb, 400px WebP + brand veil + 1-line title/desc) ──
  if (isStage) {
    const primaryType = getPrimaryActivityType(resource.activityType);
    const tipoColor = getTipoColorVar(resource.activityType);
    const showSubjectTag = variant === 'home' && !!subj;
    const hasRealImg = !!imgSrc && !imgFailed;
    const useNextOpt = hasRealImg && isProxiableUrl(imgSrc);
    const subjColor = subj?.color || '#5b8def';

    return (
      <article
        className="wv-card"
        role="button"
        tabIndex={0}
        aria-label={resource.title}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
      >
        <div
          className={`wv-thumb${hasRealImg ? ' real' : ''}`}
          style={{ '--c': subjColor } as CSSProperties}
        >
          {hasRealImg ? (
            useNextOpt ? (
              <Image
                src={imgSrc!}
                alt=""
                width={400}
                height={184}
                sizes="400px"
                quality={75}
                loading="lazy"
                draggable={false}
                className="wv-img"
                onError={() => setImgFailed(true)}
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={imgSrc!}
                alt=""
                width={400}
                height={184}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="wv-img"
                onError={() => setImgFailed(true)}
              />
            )
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fallbackSrc}
              alt=""
              width={400}
              height={184}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="wv-img"
            />
          )}

          {showSubjectTag ? (
            <span
              className="wv-tag"
              style={{ '--c': subj.color || '#5b8def' } as CSSProperties}
            >
              {subj.icon && (
                <SubjectIcon
                  icon={subj.icon}
                  color="currentColor"
                  size={14}
                  fallback={subj.name.charAt(0)}
                />
              )}
              {subj.name}
            </span>
          ) : (
            <>
              {primaryType && (
                <span
                  className="wv-tag wv-tag-tipo"
                  style={{ '--c': tipoColor } as CSSProperties}
                >
                  <i />
                  {primaryType}
                </span>
              )}
              {showViews && resource.views > 0 && (
                <span className="wv-vistas">
                  <Eye size={13} />
                  {formatMiles(resource.views)}
                </span>
              )}
            </>
          )}
        </div>

        <div className="wv-card-txt">
          <b>{highlightQuery(resource.title, highlight)}</b>
          <p>{resource.description || '\u00A0'}</p>
        </div>
      </article>
    );
  }

  // ── Legacy Card (mobile / admin) ──
  const badgeColor = resource.activityType
    ? ACTIVITY_COLORS[resource.activityType.split(',')[0].trim()] || '#6b7280'
    : '#6b7280';

  const hasImage = !!imgSrc;

  return (
    <div
      className="resource-card rounded-2xl overflow-hidden cursor-pointer flex flex-col h-full"
      style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
      onClick={onClick}
    >
      <div className="relative w-full aspect-video overflow-hidden" style={{ background: 'var(--sidebar)' }}>
        {hasImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imgSrc!}
            alt={resource.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2" style={{ color: 'var(--muted)' }}>
            <ImageOff size={28} />
            <span className="text-xs">Sin imagen</span>
          </div>
        )}

        {resource.activityType && (
          <span
            className="absolute top-2 left-2 text-xs sm:text-sm font-bold px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-white z-10"
            style={{ background: badgeColor }}
          >
            {resource.activityType.split(',')[0].trim()}
          </span>
        )}

        {showViews && resource.views > 0 && (
          <span className="absolute top-3 right-3 flex items-center gap-1 text-sm text-white/80 bg-black/50 px-3 py-1.5 rounded-full z-10">
            <Eye size={14} /> {resource.views}
          </span>
        )}
      </div>

      {compact ? (
        <div className="px-3 pt-2 pb-2.5 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-white leading-snug line-clamp-1 flex-1 min-w-0">
              {resource.title}
            </h3>
            {resource.linkUrl && (
              <a
                href={resource.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="icon-btn shrink-0 flex items-center justify-center rounded-lg transition-colors hover:bg-white/10"
                style={{ color: 'var(--accent)', width: 28, height: 28 }}
              >
                <ExternalLink size={15} />
              </a>
            )}
          </div>
          {resource.description && (
            <p className="text-xs line-clamp-1 mt-0.5" style={{ color: 'var(--muted)' }}>
              {resource.description}
            </p>
          )}
        </div>
      ) : (
        <div className="p-3 sm:p-5 flex flex-col flex-1">
          <h3 className="text-base sm:text-lg font-bold text-white leading-snug line-clamp-2 mb-1.5">
            {resource.title}
          </h3>
          <p className="text-sm line-clamp-2 mb-3" style={{ color: 'var(--muted)', minHeight: '2.5em' }}>
            {resource.description || '\u00A0'}
          </p>
          <div className="mt-auto flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              {resource.author && (
                <span className="text-xs truncate max-w-[90px] sm:max-w-[130px]" style={{ color: 'var(--muted)' }}>
                  {resource.author}
                </span>
              )}
              {resource.course && (
                <span className="text-xs px-2 py-0.5 rounded shrink-0" style={{ background: 'rgba(124,58,237,0.25)', color: '#c4b5fd' }}>
                  {resource.course.trim()}
                </span>
              )}
            </div>
            {resource.linkUrl && (
              <a
                href={resource.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="icon-btn shrink-0 flex items-center justify-center rounded-lg transition-colors hover:bg-white/10"
                style={{ color: 'var(--accent)', width: 36, height: 36 }}
              >
                <ExternalLink size={20} />
              </a>
            )}
          </div>
          {resource.oaCode && (
            <div className="mt-2">
              <span className="text-xs px-2 py-0.5 rounded font-mono" style={{ background: 'rgba(245,197,24,0.15)', color: 'var(--accent)' }}>
                {resource.oaCode}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
