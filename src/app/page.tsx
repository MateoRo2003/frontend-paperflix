'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback, useMemo, type CSSProperties } from 'react';
import { getSlides, getFeatured, getSubjects, getResources, getSettings } from '@/lib/api';
import { Resource, Subject, Slide } from '@/types';
import ResourceCard from '@/components/ResourceCard';
import ResourceModal from '@/components/ResourceModal';
import SearchBar from '@/components/SearchBar';
import { GridSkeleton } from '@/components/Skeleton';
import { ChevronRight, ChevronLeft, Inbox, X } from 'lucide-react';
import { SubjectIcon } from '@/components/SubjectIcon';
import { useDataSync } from '@/hooks/useDataSync';
import { useStage } from '@/contexts/StageContext';
import { buildFallbackThumbBg, resolveImgUrl } from '@/lib/v8-helpers';

function isProxiable(url: string): boolean {
  try { return new URL(url).protocol === 'https:'; }
  catch { return false; }
}

interface SubjectRow {
  subject: Subject;
  resources: Resource[];
}

function renderHeroTitle(title: string) {
  // Subtle v8 emphasis: keep light weight (300) and bold the key 2nd/longest word when plain text
  const words = title.trim().split(/\s+/);
  if (words.length <= 1) return <b>{title}</b>;
  let boldIdx = 1;
  if (words[1] && words[1].length <= 2 && words.length > 2) boldIdx = 2;
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          {i > 0 ? ' ' : ''}
          {i === boldIdx ? <b>{w}</b> : w}
        </span>
      ))}
    </>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { isStage, theme } = useStage();
  const [slides, setSlides]               = useState<Slide[]>([]);
  const [featured, setFeatured]           = useState<Resource[]>([]);
  const [allSubjects, setAllSubjects]     = useState<Subject[]>([]);
  const [subjectRows, setSubjectRows]     = useState<SubjectRow[]>([]);
  const [searchResults, setSearchResults]   = useState<Resource[] | null>(null);
  const [searching, setSearching]           = useState(false);
  const [searchQuery, setSearchQuery]       = useState('');
  const [searchPage, setSearchPage]         = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(1);
  const [searchTotal, setSearchTotal]       = useState(0);
  const [selected, setSelected]           = useState<Resource | null>(null);
  const [loading, setLoading]             = useState(true);
  const [rowsLoading, setRowsLoading]     = useState(true);
  const [heroIdx, setHeroIdx]             = useState(0);
  const [prevHeroIdx, setPrevHeroIdx]     = useState<number | null>(null);
  const [heroKey, setHeroKey]             = useState(0);
  const [kbOpen, setKbOpen]               = useState(false);

  const subjectsById = useMemo(() => {
    const map: Record<number, Subject> = {};
    allSubjects.forEach((s) => { map[s.id] = s; });
    return map;
  }, [allSubjects]);

  const fetchHome = useCallback(() => {
    Promise.all([getSlides(), getFeatured(), getSubjects(), getSettings()])
      .then(async ([sl, f, fetchedSubjects, settings]) => {
        setSlides(sl);
        setFeatured(f);
        setAllSubjects(fetchedSubjects);
        setLoading(false);

        const visibleRaw = settings['home_visible_subjects'];
        const visibleIds: number[] | null = visibleRaw ? JSON.parse(visibleRaw) : null;
        const subjects = visibleIds
          ? fetchedSubjects.filter((s: Subject) => visibleIds.includes(s.id))
          : fetchedSubjects;

        setRowsLoading(true);
        const rows = await Promise.all(
          subjects.map(async (subject: Subject) => {
            try {
              const res = await getResources({ subjectId: subject.id, limit: 4, page: 1, random: true });
              return { subject, resources: res.data };
            } catch {
              return { subject, resources: [] };
            }
          })
        );
        setSubjectRows(rows.filter((r: SubjectRow) => r.resources.length > 0));
        setRowsLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => { fetchHome(); }, [fetchHome]);
  useDataSync(fetchHome);

  const heroItems: (Slide | Resource)[] = slides.length > 0 ? slides : featured.slice(0, 5);

  // Legacy auto-advance (6s interval). In v8 stage, CSS animationend on .wv-avance (7s) drives transitions.
  useEffect(() => {
    if (isStage || heroItems.length <= 1) return;
    const t = setInterval(() => {
      setHeroIdx(i => {
        setHeroKey(k => k + 1);
        return (i + 1) % heroItems.length;
      });
    }, 6000);
    return () => clearInterval(t);
  }, [isStage, heroItems.length]);

  const goHero = useCallback((nextIdx: number) => {
    setHeroIdx((curr) => {
      if (heroItems.length === 0) return 0;
      const target = (nextIdx + heroItems.length) % heroItems.length;
      if (target !== curr) setPrevHeroIdx(curr);
      return target;
    });
    setHeroKey(k => k + 1);
  }, [heroItems.length]);

  const fetchSearch = useCallback(async (q: string, page: number) => {
    setSearching(true);
    try {
      const res = await getResources({ search: q, limit: 8, page });
      setSearchResults(res.data);
      setSearchTotal(res.total);
      setSearchTotalPages(res.totalPages);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSearch = useCallback((q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults(null);
      setSearchTotal(0);
      setSearchTotalPages(1);
      setSearchPage(1);
      return;
    }
    setSearchPage(1);
    fetchSearch(q, 1);
  }, [fetchSearch]);

  useEffect(() => {
    if (searchQuery.trim() && searchPage > 0) fetchSearch(searchQuery, searchPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchPage]);

  // Build 8 balanced cards for v8 Home (1 per visible subject, topped up to 8 from fetched rows)
  const v8HomeCards = useMemo(() => {
    const out: { resource: Resource; subject: Subject }[] = [];
    const seen = new Set<number>();
    for (const row of subjectRows) {
      const first = row.resources[0];
      if (first && !seen.has(first.id)) {
        seen.add(first.id);
        out.push({ resource: first, subject: row.subject });
      }
    }
    if (out.length < 8) {
      for (let idx = 1; idx < 4 && out.length < 8; idx++) {
        for (const row of subjectRows) {
          if (out.length >= 8) break;
          const r = row.resources[idx];
          if (r && !seen.has(r.id)) {
            seen.add(r.id);
            out.push({ resource: r, subject: row.subject });
          }
        }
      }
    }
    return out.slice(0, 8);
  }, [subjectRows]);

  const hero = heroItems[heroIdx];
  const prevHero = prevHeroIdx !== null ? heroItems[prevHeroIdx] : null;
  const heroIsSlide = hero && 'buttonText' in hero;

  function handleHeroClick() {
    if (!hero) return;
    if (heroIsSlide) {
      const slide = hero as Slide;
      if (slide.linkUrl) {
        if (slide.linkUrl.startsWith('/')) {
          router.push(slide.linkUrl);
        } else {
          window.open(slide.linkUrl, '_blank', 'noopener,noreferrer');
        }
      }
    } else {
      setSelected(hero as Resource);
    }
  }

  // ── v8 Desktop / WebView Home ────────────────────────────────────────────
  if (isStage) {
    const isClaro = theme === 'claro';
    const heroPaused = kbOpen || !!selected || !!searchQuery.trim() || heroItems.length <= 1;

    const getHeroSubject = (item: Slide | Resource | null | undefined): Subject | undefined => {
      if (!item) return undefined;
      if ('subjectId' in item) {
        return subjectsById[item.subjectId] || item.subject;
      }
      const link = item.linkUrl || '';
      if (link.startsWith('/')) {
        const slug = link.slice(1).split('/')[0];
        return allSubjects.find((s) => s.slug === slug);
      }
      return undefined;
    };

    const heroSubj = getHeroSubject(hero);
    const renderHeroArte = (item: Slide | Resource, idx: number, entering: boolean) => {
      const img = resolveImgUrl(item.imageUrl);
      const subj = getHeroSubject(item);
      const fallback = buildFallbackThumbBg(subj?.slug, subj?.color, 101 + idx * 7, isClaro, 1350, 272);
      return (
        <div
          key={`${entering ? 'in' : 'prev'}-${idx}-${heroKey}`}
          className={`wv-hero-arte${entering ? ' entra' : ''}`}
          style={{ backgroundImage: fallback }}
        >
          {img && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={img} alt={item.title} />
          )}
        </div>
      );
    };

    const subtitle = hero
      ? (heroIsSlide ? (hero as Slide).subtitle : (hero as Resource).description)
      : '';
    const ctaText = hero
      ? (heroIsSlide ? ((hero as Slide).buttonText || 'Explorar catálogo') : 'Ver recurso')
      : '';

    return (
      <>
        {/* ── Hero Banner ── */}
        {loading && !hero ? (
          <div className="wv-hero">
            <div className="wv-sk" style={{ width: '100%', height: '100%', borderRadius: 0 }} />
          </div>
        ) : hero ? (
          <section
            className={`wv-hero${heroPaused ? ' pausa' : ''}`}
            onClick={handleHeroClick}
          >
            {prevHero && prevHeroIdx !== null && prevHeroIdx !== heroIdx && renderHeroArte(prevHero, prevHeroIdx, false)}
            {renderHeroArte(hero, heroIdx, prevHeroIdx !== null)}

            <div key={`txt-${heroKey}`} className={`wv-hero-txt${prevHeroIdx !== null ? ' entra' : ''}`}>
              {heroSubj && (
                <span
                  className="wv-tag wv-tag-hero"
                  style={{ '--c': heroSubj.color || '#5b8def' } as CSSProperties}
                >
                  <SubjectIcon icon={heroSubj.icon} color="currentColor" size={14} fallback={heroSubj.name.charAt(0)} />
                  {heroSubj.name}
                </span>
              )}
              <h2>{renderHeroTitle(hero.title)}</h2>
              {subtitle && <p>{subtitle}</p>}
              <span className="wv-hero-cta">
                {ctaText}
                <ChevronRight size={16} />
              </span>
            </div>

            <div
              className="wv-hero-buscar wv-borde-vivo"
              onClick={(e) => e.stopPropagation()}
            >
              <SearchBar
                value={searchQuery}
                onSearch={handleSearch}
                placeholder="Buscar recursos"
                count={searchQuery.trim() && searchResults !== null ? searchTotal : null}
                onOpenChange={setKbOpen}
              />
            </div>

            {heroItems.length > 1 && (
              <div className="wv-hero-nav" onClick={(e) => e.stopPropagation()}>
                <div className="wv-puntos">
                  {heroItems.map((_item, i) =>
                    i === heroIdx ? (
                      <i key={i} className="on">
                        <b
                          key={`av-${heroKey}`}
                          className="wv-avance"
                          onAnimationEnd={() => goHero(heroIdx + 1)}
                        />
                      </i>
                    ) : (
                      <i
                        key={i}
                        role="button"
                        aria-label={`Portada ${i + 1}`}
                        onClick={() => goHero(i)}
                      />
                    )
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Anterior"
                  onClick={() => goHero(heroIdx - 1)}
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  aria-label="Siguiente"
                  onClick={() => goHero(heroIdx + 1)}
                >
                  <ChevronRight size={24} />
                </button>
              </div>
            )}
          </section>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
            <div className="wv-borde-vivo" style={{ position: 'relative' }}>
              <SearchBar
                value={searchQuery}
                onSearch={handleSearch}
                placeholder="Buscar recursos"
                count={searchQuery.trim() && searchResults !== null ? searchTotal : null}
                onOpenChange={setKbOpen}
              />
            </div>
          </div>
        )}

        {/* ── Grid de resultados o 8 recursos de Inicio ── */}
        {searchResults !== null ? (
          searching ? (
            <div className="wv-grid">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="wv-card-sk">
                  <div className="wv-sk" />
                  <div style={{ padding: '12px 16px 14px' }}>
                    <div className="wv-sk" style={{ height: 14, width: '76%' }} />
                    <div className="wv-sk" style={{ height: 11, width: '52%', marginTop: 9 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : searchResults.length === 0 ? (
            <div className="wv-vacio">
              <span className="wv-vacio-ic"><Inbox size={28} /></span>
              <b>Sin resultados para «{searchQuery}»</b>
              <p>Prueba con otra palabra o explora una asignatura.</p>
              <div>
                <button
                  type="button"
                  className="wv-btn wv-btn-pri"
                  onClick={() => handleSearch('')}
                >
                  <X size={18} />
                  Limpiar búsqueda
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="wv-grid">
                {searchResults.map((r) => (
                  <ResourceCard
                    key={r.id}
                    resource={r}
                    variant="home"
                    highlight={searchQuery}
                    subjectOverride={subjectsById[r.subjectId]}
                    onClick={() => setSelected({ ...r, subject: subjectsById[r.subjectId] || r.subject })}
                  />
                ))}
              </div>
              {searchTotalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                  <div className="wv-pag">
                    <button
                      type="button"
                      disabled={searchPage === 1}
                      onClick={() => setSearchPage((p) => p - 1)}
                      aria-label="Anterior"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <span>{searchPage} / {searchTotalPages}</span>
                    <button
                      type="button"
                      disabled={searchPage === searchTotalPages}
                      onClick={() => setSearchPage((p) => p + 1)}
                      aria-label="Siguiente"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )
        ) : rowsLoading && v8HomeCards.length === 0 ? (
          <div className="wv-grid">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="wv-card-sk">
                <div className="wv-sk" />
                <div style={{ padding: '12px 16px 14px' }}>
                  <div className="wv-sk" style={{ height: 14, width: '76%' }} />
                  <div className="wv-sk" style={{ height: 11, width: '52%', marginTop: 9 }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="wv-grid">
            {v8HomeCards.map(({ resource, subject }) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                variant="home"
                subjectOverride={subject}
                onClick={() => setSelected({ ...resource, subject })}
              />
            ))}
          </div>
        )}

        {selected && (
          <ResourceModal
            resource={selected}
            subjectOverride={subjectsById[selected.subjectId] || selected.subject}
            onClose={() => setSelected(null)}
          />
        )}
      </>
    );
  }

  // ── Legacy Home (mobile < 768px) ─────────────────────────────────────────
  return (
    <div className="flex flex-col flex-1 p-3 sm:p-4 md:p-5 gap-3 md:gap-4">

      {/* ── Hero Banner ────────────────────────────────────────────── */}
      {(loading || hero) && (
        <div
          className="relative w-full rounded-2xl overflow-hidden select-none"
          style={{ height: 'clamp(210px, 33vw, 350px)' }}
        >
          {hero ? (
            <>
              <div key={heroKey} className="absolute inset-0 hero-img-enter">
                {hero.imageUrl && isProxiable(hero.imageUrl) ? (
                  <Image
                    src={hero.imageUrl}
                    alt={hero.title}
                    fill
                    priority
                    sizes="(max-width: 1200px) 100vw, 1000px"
                    className="object-cover"
                  />
                ) : hero.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={hero.imageUrl} alt={hero.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full" style={{ background: 'linear-gradient(135deg, #1e0d38 0%, #2d1469 100%)' }} />
                )}
              </div>

              <div className="hero-overlay absolute inset-0" />

              <div
                className="relative z-10 pl-14 pr-5 pb-6 md:pl-24 md:pr-20 md:pb-8 flex flex-col justify-end h-full cursor-pointer"
                onClick={handleHeroClick}
                style={{ paddingTop: 32 }}
              >
                {!heroIsSlide && (hero as Resource).subject && (
                  <span
                    className="text-xs font-bold px-3 py-1.5 rounded-full mb-3 w-fit"
                    style={{ background: 'rgba(245,197,24,0.18)', color: 'var(--accent)', border: '1px solid rgba(245,197,24,0.3)' }}
                  >
                    {(hero as Resource).subject!.name}
                  </span>
                )}

                <h1 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white mb-2 md:mb-3 max-w-2xl leading-tight" style={{ textShadow: '0 2px 16px rgba(0,0,0,0.5)' }}>
                  {hero.title}
                </h1>

                {(heroIsSlide ? (hero as Slide).subtitle : (hero as Resource).description) && (
                  <p className="hidden sm:block text-sm sm:text-base max-w-lg line-clamp-2 mb-4" style={{ color: 'rgba(226,217,243,0.8)' }}>
                    {heroIsSlide ? (hero as Slide).subtitle : (hero as Resource).description}
                  </p>
                )}

                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm transition-all hover:opacity-90"
                    style={{ background: 'var(--accent)', color: '#1e0d38' }}
                  >
                    {heroIsSlide ? ((hero as Slide).buttonText || 'Ver más') : 'Ver recurso'}
                  </span>
                  {heroItems.length > 1 && (
                    <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.45)' }}>
                      {heroIdx + 1} / {heroItems.length}
                    </span>
                  )}
                </div>
              </div>

              {heroItems.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); goHero((heroIdx - 1 + heroItems.length) % heroItems.length); }}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-sm transition-all w-9 h-9 md:w-14 md:h-14"
                    style={{ color: 'white', border: '1px solid rgba(255,255,255,0.15)' }}
                  >
                    <ChevronLeft className="w-4 h-4 md:w-6 md:h-6" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); goHero((heroIdx + 1) % heroItems.length); }}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-sm transition-all w-9 h-9 md:w-14 md:h-14"
                    style={{ color: 'white', border: '1px solid rgba(255,255,255,0.15)' }}
                  >
                    <ChevronRight className="w-4 h-4 md:w-6 md:h-6" />
                  </button>
                </>
              )}

              {heroItems.length > 1 && (
                <div className="absolute bottom-0 left-0 right-0 z-20 px-4 sm:px-10 pb-3 sm:pb-5">
                  <div className="flex justify-center gap-1.5 mb-2">
                    {heroItems.map((_item, i) => (
                      <button
                        key={i}
                        onClick={(e) => { e.stopPropagation(); goHero(i); }}
                        className="rounded-full transition-all duration-300"
                        style={{
                          width:  i === heroIdx ? 'clamp(12px, 4vw, 28px)' : 'clamp(4px, 1.5vw, 8px)',
                          height: 'clamp(4px, 1.2vw, 8px)',
                          background: i === heroIdx ? 'var(--accent)' : 'rgba(255,255,255,0.3)',
                        }}
                      />
                    ))}
                  </div>
                  <div className="w-full rounded-full overflow-hidden" style={{ height: 2, background: 'rgba(255,255,255,0.12)' }}>
                    <div
                      key={`progress-${heroKey}`}
                      className="hero-progress h-full rounded-full"
                      style={{ background: 'var(--accent)' }}
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="skeleton w-full h-full" />
          )}
        </div>
      )}

      {/* ── Search ──────────────────────────────────────────────────── */}
      <SearchBar onSearch={handleSearch} />

      {/* ── Search Results ──────────────────────────────────────────── */}
      {searchResults !== null && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-white">
            {searching ? 'Buscando...' : `${searchTotal} resultado${searchTotal !== 1 ? 's' : ''}`}
          </h2>
          {searching ? <GridSkeleton count={8} /> : (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
                {searchResults.map(r => (
                  <ResourceCard key={r.id} resource={r} onClick={() => setSelected(r)} compact />
                ))}
              </div>

              {searchTotalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    disabled={searchPage === 1}
                    onClick={() => setSearchPage(p => p - 1)}
                    className="flex items-center justify-center rounded-xl disabled:opacity-30 hover:bg-white/5 transition-colors"
                    style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', width: 42, height: 42 }}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {Array.from({ length: Math.min(searchTotalPages, 5) }, (_, i) => {
                    const p = Math.max(1, Math.min(searchPage - 2, searchTotalPages - 4)) + i;
                    return (
                      <button
                        key={p}
                        onClick={() => setSearchPage(p)}
                        className="flex items-center justify-center rounded-xl text-sm font-semibold transition-colors"
                        style={{
                          width: 42, height: 42,
                          background: p === searchPage ? 'var(--purple)' : 'var(--card)',
                          color: p === searchPage ? '#fff' : 'var(--muted)',
                          border: `1px solid ${p === searchPage ? 'rgba(124,58,237,0.5)' : 'var(--border)'}`,
                        }}
                      >{p}</button>
                    );
                  })}
                  <button
                    disabled={searchPage === searchTotalPages}
                    onClick={() => setSearchPage(p => p + 1)}
                    className="flex items-center justify-center rounded-xl disabled:opacity-30 hover:bg-white/5 transition-colors"
                    style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', width: 42, height: 42 }}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* ── Grid de asignaturas ──────────────────────────────────────── */}
      {searchResults === null && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {rowsLoading && subjectRows.length === 0
            ? [...Array(4)].map((_, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <div className="skeleton rounded-xl h-6 w-3/4" />
                  <div className="skeleton rounded-2xl" style={{ minHeight: 220 }} />
                </div>
              ))
            : subjectRows.map(({ subject, resources }) => {
                const top = resources[0];
                if (!top) return null;
                return (
                  <div key={subject.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <SubjectIcon icon={subject.icon} color={subject.color} size={16} fallback={subject.name.charAt(0)} />
                        <span className="text-white font-bold text-sm truncate">{subject.name}</span>
                      </div>
                      <Link
                        href={`/${subject.slug}`}
                        className="flex items-center gap-0.5 text-xs font-semibold shrink-0 ml-2 hover:opacity-75 transition-opacity"
                        style={{ color: 'var(--accent)' }}
                      >
                        Ver todos <ChevronRight size={12} />
                      </Link>
                    </div>
                    <ResourceCard resource={top} onClick={() => setSelected(top)} compact />
                  </div>
                );
              })
          }
        </div>
      )}

      {selected && <ResourceModal resource={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
