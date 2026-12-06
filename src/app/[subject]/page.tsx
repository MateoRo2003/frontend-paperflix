'use client';
import { useState, useEffect, useCallback, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'next/navigation';
import { getSubject, getResources, getSubjects, getResourceFilters } from '@/lib/api';
import { Resource, Subject } from '@/types';
import ResourceCard from '@/components/ResourceCard';
import ResourceModal from '@/components/ResourceModal';
import SuggestionModal from '@/components/SuggestionModal';
import SearchBar from '@/components/SearchBar';
import { GridSkeleton } from '@/components/Skeleton';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Lightbulb,
  ChevronDown,
  Target,
  Layers,
  RotateCcw,
  Check,
  Inbox,
} from 'lucide-react';
import { useDataSync } from '@/hooks/useDataSync';
import { SubjectIcon } from '@/components/SubjectIcon';
import { useStage } from '@/contexts/StageContext';
import {
  getCourseMeta,
  getSubjectColors,
  getTipoColorVar,
  sortCoursesV8,
} from '@/lib/v8-helpers';

export default function SubjectPage() {
  const { subject: slug } = useParams() as { subject: string };
  const { isStage, portalContainer } = useStage();

  const [subject, setSubject]               = useState<Subject | null>(null);
  const [allSubjects, setAllSubjects]       = useState<Subject[]>([]);
  const [resources, setResources]           = useState<Resource[]>([]);
  const [total, setTotal]                   = useState(0);
  const [totalPages, setTotalPages]         = useState(1);
  const [loading, setLoading]               = useState(true);
  const [selected, setSelected]             = useState<Resource | null>(null);
  const [showSuggestion, setShowSuggestion] = useState(false);

  // ── Filter options (from API) ──────────────────────────────────
  const [availCourses, setAvailCourses]             = useState<string[]>([]);
  const [availUnits, setAvailUnits]                 = useState<{ id: number; name: string; oaDescription?: string | null }[]>([]);
  const [availActTypes, setAvailActTypes]           = useState<string[]>([]);
  const [filtersLoading, setFiltersLoading]         = useState(false);
  const [filtersInitialized, setFiltersInitialized] = useState(false);
  const baseUnitsRef    = useRef<{ id: number; name: string; oaDescription?: string | null }[]>([]);
  const baseActTypesRef = useRef<string[]>([]);

  // ── Active filter values ───────────────────────────────────────
  const [page, setPage]                 = useState(1);
  const [search, setSearch]             = useState('');
  const [course, setCourse]             = useState('');
  const [unitId, setUnitId]             = useState<number | undefined>();
  const [activityType, setActivityType] = useState('');

  // ── v8 Dropdown / Overlay state ────────────────────────────────
  const [openDrop, setOpenDrop] = useState<'oa' | 'tipo' | null>(null);
  const tipoDropRef = useRef<HTMLDivElement>(null);

  // Close floating tipo popover on outside click
  useEffect(() => {
    if (openDrop !== 'tipo') return;
    const onPointerDown = (e: PointerEvent) => {
      if (tipoDropRef.current && !tipoDropRef.current.contains(e.target as Node)) {
        setOpenDrop(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [openDrop]);

  // Reset filters when navigating between subjects
  useEffect(() => {
    setSubject(null);
    setResources([]);
    setPage(1);
    setSearch('');
    setCourse('');
    setUnitId(undefined);
    setActivityType('');
    setOpenDrop(null);
    setFiltersInitialized(false);
    setLoading(true);

    getSubjects().then(setAllSubjects).catch(() => {});
    getSubject(slug)
      .then(async (s) => {
        setSubject(s);
        const f = await getResourceFilters(s.id);
        setAvailCourses(sortCoursesV8(f.courses));
        setAvailUnits(f.units);
        setAvailActTypes(f.activityTypes);
        baseUnitsRef.current    = f.units;
        baseActTypesRef.current = f.activityTypes;
        setFiltersInitialized(true);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [slug]);

  // When course changes, load dependent options
  useEffect(() => {
    if (!subject) return;
    if (!course) {
      setAvailUnits(baseUnitsRef.current);
      setAvailActTypes(baseActTypesRef.current);
      setUnitId(prev => baseUnitsRef.current.some(u => u.id === prev) ? prev : undefined);
      setActivityType(prev => baseActTypesRef.current.includes(prev) ? prev : '');
      return;
    }
    setFiltersLoading(true);
    getResourceFilters(subject.id, course)
      .then(f => {
        setAvailUnits(f.units);
        setAvailActTypes(f.activityTypes);
        setUnitId(prev => f.units.some(u => u.id === prev) ? prev : undefined);
        setActivityType(prev => f.activityTypes.includes(prev) ? prev : '');
      })
      .catch(() => {})
      .finally(() => setFiltersLoading(false));
  }, [subject, course]);

  const load = useCallback(async () => {
    if (!subject) return;
    setLoading(true);
    try {
      const res = await getResources({
        subjectId: subject.id,
        unitId,
        activityType: activityType || undefined,
        course: course || undefined,
        search: search || undefined,
        page,
        limit: 8,
      });
      setResources(res.data);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } finally {
      setLoading(false);
    }
  }, [subject, unitId, activityType, course, search, page]);

  useEffect(() => { load(); }, [load]);
  useDataSync(load);

  function reset() {
    setCourse('');
    setUnitId(undefined);
    setActivityType('');
    setSearch('');
    setPage(1);
    setOpenDrop(null);
  }

  const hasActiveFilters = !!course || !!unitId || !!activityType || !!search;
  const courseSelected   = !!course;

  if (!subject && !loading) {
    if (isStage) {
      return (
        <div className="wv-vacio">
          <span className="wv-vacio-ic"><Inbox size={28} /></span>
          <b>Asignatura no encontrada</b>
          <p>Verifica la dirección o elige una asignatura en el menú lateral.</p>
        </div>
      );
    }
    return (
      <div className="p-10 text-center" style={{ color: 'var(--muted)' }}>
        <p className="text-3xl mb-3">🔍</p>
        <p className="text-lg font-medium">Asignatura no encontrada</p>
      </div>
    );
  }

  const isObj        = /\b(objetivo|oa)\b/i.test(availUnits[0]?.name || '');
  const allUnitsText = isObj ? 'Todos los objetivos' : 'Todas las unidades';
  const selectedUnit = availUnits.find((u) => u.id === unitId);

  // ── v8 Desktop / WebView Subject view ────────────────────────────────────
  if (isStage) {
    const { c, c2 } = getSubjectColors(subject?.slug, subject?.color);
    const manyLevels = availCourses.length >= 9;
    const cleanOaText = (desc?: string | null) =>
      desc ? desc.replace(/^\d+\s+/, '').trim() : '';

    const oaOverlay = openDrop === 'oa' && availUnits.length > 0 && portalContainer
      ? createPortal(
          <div
            className="wv-lista-capa"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpenDrop(null);
            }}
          >
            <div className="wv-lista" role="listbox" aria-label={isObj ? 'Objetivo de aprendizaje' : 'Unidad'}>
              <div className="wv-lista-top">
                <b>{isObj ? 'Objetivo de aprendizaje' : 'Unidad / Objetivo'}</b>
                <span>
                  {subject?.name}
                  {course ? ` · ${getCourseMeta(course).long}` : ''}
                </span>
                <button
                  type="button"
                  className="wv-cerrar"
                  onClick={() => setOpenDrop(null)}
                  aria-label="Cerrar"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="wv-lista-ops">
                <button
                  type="button"
                  className={`wv-op${!unitId ? ' on' : ''}`}
                  onClick={() => {
                    setUnitId(undefined);
                    setPage(1);
                    setOpenDrop(null);
                  }}
                >
                  <span>{allUnitsText}</span>
                  <Check className="wv-op-ok" size={20} />
                </button>
                {availUnits.map((u) => {
                  const desc = cleanOaText(u.oaDescription);
                  const active = unitId === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      className={`wv-op${active ? ' on' : ''}`}
                      onClick={() => {
                        setUnitId(u.id);
                        setPage(1);
                        setOpenDrop(null);
                      }}
                    >
                      {desc ? (
                        <>
                          <small>{u.name}</small>
                          <span>{desc}</span>
                        </>
                      ) : (
                        <span>{u.name}</span>
                      )}
                      <Check className="wv-op-ok" size={20} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          portalContainer,
        )
      : null;

    return (
      <>
        <section
          className="wv-modulo"
          style={{ '--c': c, '--c2': c2 } as CSSProperties}
        >
          <div className="wv-modulo-fondo">
            {subject && (
              <span className="wv-modulo-arte">
                <SubjectIcon icon={subject.icon} color="currentColor" size={240} />
              </span>
            )}
          </div>

          <div className="wv-mod-top">
            <h1>
              <span className="wv-icono-asig">
                {subject && (
                  <SubjectIcon icon={subject.icon} color="currentColor" size={23} fallback={subject.name.charAt(0)} />
                )}
              </span>
              {subject?.name || '...'}
            </h1>

            <button
              type="button"
              className="wv-sugerir"
              onClick={() => setShowSuggestion(true)}
            >
              <Lightbulb size={15} />
              Sugerir
            </button>

            <div className="wv-mod-acc wv-borde-vivo">
              <SearchBar
                value={search}
                onSearch={(q) => { setSearch(q); setPage(1); }}
                placeholder={`Buscar en ${subject?.name || 'esta asignatura'}`}
                count={search.trim() ? total : null}
              />
            </div>
          </div>

          <div className="wv-mod-abajo">
            <div className={`wv-filtros${manyLevels ? ' largo' : ''}`}>
              {/* Course segmented tabs */}
              {!filtersInitialized ? (
                <div className="wv-tabs">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="wv-sk" style={{ width: 52, height: 46, borderRadius: 12 }} />
                  ))}
                </div>
              ) : availCourses.length > 0 ? (
                <div
                  className={`wv-tabs${manyLevels ? ' largo' : ''}`}
                  role="tablist"
                  aria-label="Nivel"
                >
                  <button
                    type="button"
                    className={`wv-tab${!course ? ' on' : ''}`}
                    title="Todos los niveles"
                    onClick={() => { setCourse(''); setPage(1); }}
                  >
                    Todos
                  </button>
                  {availCourses.map((lv) => {
                    const meta = getCourseMeta(lv);
                    const active = course === lv;
                    return (
                      <button
                        key={lv}
                        type="button"
                        className={`wv-tab${active ? ' on' : ''}`}
                        title={meta.long}
                        onClick={() => {
                          setCourse((prev) => (prev === lv ? '' : lv));
                          setPage(1);
                        }}
                      >
                        {meta.short}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {/* Objetivo + Tipo dropdowns + Limpiar */}
              <div className="wv-mod-fila">
                {availUnits.length > 0 && (
                  <div className={`wv-drop wv-drop-oa${openDrop === 'oa' ? ' abierto' : ''}`}>
                    <button
                      type="button"
                      className={`wv-drop-btn${unitId ? ' activo' : ''}`}
                      aria-expanded={openDrop === 'oa'}
                      onClick={() => setOpenDrop((d) => (d === 'oa' ? null : 'oa'))}
                    >
                      <Target size={15} />
                      <span className="wv-drop-lbl">
                        {selectedUnit ? (
                          selectedUnit.oaDescription ? (
                            <>
                              <b>{selectedUnit.name}</b>
                              {cleanOaText(selectedUnit.oaDescription)}
                            </>
                          ) : (
                            selectedUnit.name
                          )
                        ) : (
                          filtersLoading ? 'Cargando…' : allUnitsText
                        )}
                      </span>
                      <ChevronDown className="wv-drop-flecha" size={16} />
                    </button>
                  </div>
                )}

                {availActTypes.length > 0 && (
                  <div
                    ref={tipoDropRef}
                    className={`wv-drop wv-drop-tipo${openDrop === 'tipo' ? ' abierto' : ''}`}
                  >
                    <button
                      type="button"
                      className={`wv-drop-btn${activityType ? ' activo' : ''}`}
                      aria-expanded={openDrop === 'tipo'}
                      onClick={() => setOpenDrop((d) => (d === 'tipo' ? null : 'tipo'))}
                    >
                      {activityType ? (
                        <i
                          className="wv-punto"
                          style={{ '--c': getTipoColorVar(activityType) } as CSSProperties}
                        />
                      ) : (
                        <Layers size={15} />
                      )}
                      <span className="wv-drop-lbl">
                        {activityType || 'Todos los tipos'}
                      </span>
                      <ChevronDown className="wv-drop-flecha" size={16} />
                    </button>

                    {openDrop === 'tipo' && (
                      <div className="wv-pop" role="listbox">
                        <button
                          type="button"
                          className={`wv-op${!activityType ? ' on' : ''}`}
                          onClick={() => {
                            setActivityType('');
                            setPage(1);
                            setOpenDrop(null);
                          }}
                        >
                          <span>Todos los tipos</span>
                          <Check className="wv-op-ok" size={16} />
                        </button>
                        {availActTypes.map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={`wv-op${activityType === t ? ' on' : ''}`}
                            onClick={() => {
                              setActivityType(t);
                              setPage(1);
                              setOpenDrop(null);
                            }}
                          >
                            <i style={{ '--c': getTipoColorVar(t) } as CSSProperties} />
                            <span>{t}</span>
                            <Check className="wv-op-ok" size={16} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="wv-btn wv-btn-txt wv-limpiar-f"
                    onClick={reset}
                  >
                    <RotateCcw size={16} />
                    Limpiar
                  </button>
                )}
              </div>
            </div>

            <div className="wv-mod-der">
              <div className="wv-pag">
                {totalPages > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((p) => p - 1)}
                      aria-label="Anterior"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span>{page} / {totalPages}</span>
                    <button
                      type="button"
                      disabled={page === totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      aria-label="Siguiente"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── Grid / Skeleton / Empty ── */}
        {loading ? (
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
        ) : resources.length === 0 ? (
          <div className="wv-vacio">
            <span className="wv-vacio-ic"><Inbox size={28} /></span>
            <b>{hasActiveFilters ? 'Sin resultados para estos filtros' : 'Sin recursos disponibles'}</b>
            <p>
              {hasActiveFilters
                ? 'Prueba con otro nivel o tipo de actividad, o sugiere el recurso que buscas.'
                : 'Esta asignatura aún no tiene recursos cargados.'}
            </p>
            <div>
              {hasActiveFilters && (
                <button type="button" className="wv-btn wv-btn-pri" onClick={reset}>
                  <RotateCcw size={18} />
                  Limpiar filtros
                </button>
              )}
              <button
                type="button"
                className="wv-btn"
                onClick={() => setShowSuggestion(true)}
              >
                <Lightbulb size={18} />
                Sugerir un recurso
              </button>
            </div>
          </div>
        ) : (
          <div className="wv-grid">
            {resources.map((r) => (
              <ResourceCard
                key={r.id}
                resource={r}
                variant="subject"
                highlight={search}
                subjectOverride={subject ?? undefined}
                onClick={() => setSelected({ ...r, subject: subject || r.subject })}
              />
            ))}
          </div>
        )}

        {oaOverlay}

        {selected && (
          <ResourceModal
            resource={selected}
            subjectOverride={subject ?? undefined}
            onClose={() => setSelected(null)}
          />
        )}

        {showSuggestion && (
          <SuggestionModal
            subjects={allSubjects}
            defaultSubjectId={subject?.id}
            defaultSubjectName={subject?.name}
            onClose={() => setShowSuggestion(false)}
          />
        )}
      </>
    );
  }

  // ── Legacy Subject view (mobile < 768px) ─────────────────────────────────
  const unitLabel = isObj ? 'Objetivo' : 'Unidad';

  return (
    <div className="p-3 flex flex-col gap-2">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {subject && <SubjectIcon icon={subject.icon} color={subject.color} size={28} fallback={subject.name.charAt(0)} />}
          <h1 className="text-xl font-bold text-white truncate">{subject?.name || '...'}</h1>
          {!loading && (
            <span className="text-sm shrink-0" style={{ color: 'var(--muted)' }}>
              · {total} recurso{total !== 1 ? 's' : ''}
              {hasActiveFilters && ' · filtrado'}
            </span>
          )}
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => setShowSuggestion(true)}
            className="flex items-center gap-2 px-3 rounded-xl text-sm font-medium transition-colors hover:bg-white/5"
            style={{
              height: 36,
              background: 'rgba(245,197,24,0.08)',
              border: '1px solid rgba(245,197,24,0.25)',
              color: 'var(--accent)',
            }}
            title="Sugerir un nuevo recurso"
          >
            <Lightbulb size={14} />
            <span className="hidden sm:inline">Sugerir</span>
          </button>

          {hasActiveFilters && (
            <button
              onClick={reset}
              className="flex items-center gap-1.5 px-3 rounded-xl text-sm transition-colors hover:bg-white/5"
              style={{
                height: 36,
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.25)',
                color: '#f87171',
              }}
            >
              <X size={14} /> Limpiar
            </button>
          )}
        </div>
      </div>

      {/* ── Panel de Filtros ────────────────────────────────────────── */}
      {(() => {
        const hasCourses  = availCourses.length > 0;
        const hasUnits    = availUnits.length > 0;
        const hasActTypes = availActTypes.length > 0;
        const step2Num    = hasCourses ? '2' : '1';
        return (
          <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>

            {(!filtersInitialized || hasCourses) && (
              <div className="px-3 py-1.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                    style={{ background: courseSelected ? 'var(--accent)' : 'rgba(255,255,255,0.15)', color: courseSelected ? '#1e0d38' : 'var(--muted)' }}
                  >1</span>
                  <span className="text-xs font-semibold" style={{ color: courseSelected ? 'var(--text)' : 'var(--muted)' }}>
                    Selecciona un curso
                  </span>
                </div>
                {!filtersInitialized ? (
                  <div className="flex gap-2">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="skeleton rounded-full" style={{ width: 80, height: 28 }} />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availCourses.map(c => (
                      <button
                        key={c}
                        onClick={() => { setCourse(prev => prev === c ? '' : c); setPage(1); }}
                        className="pill-btn shrink-0 rounded-full text-sm font-semibold transition-all hover:brightness-110 hover:scale-[1.03]"
                        style={{
                          height: 28, minHeight: 28, paddingLeft: 12, paddingRight: 12,
                          background: course === c ? 'var(--accent)' : 'transparent',
                          color: course === c ? '#1e0d38' : '#ffffff',
                          border: `1px solid ${course === c ? 'transparent' : 'rgba(255,255,255,0.3)'}`,
                          fontWeight: course === c ? 700 : 500,
                        }}
                      >{c}</button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {filtersInitialized && (hasUnits || hasActTypes) && (
              <div
                className="px-3 py-1.5 space-y-1.5"
                style={{ borderTop: hasCourses ? `1px solid var(--border)` : undefined }}
              >
                <div className="grid gap-2" style={{ gridTemplateColumns: hasUnits && hasActTypes ? '2fr 1fr' : '1fr' }}>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                      style={{ background: (!!unitId || !!activityType) ? 'var(--purple)' : 'rgba(255,255,255,0.15)', color: (!!unitId || !!activityType) ? '#fff' : 'var(--muted)' }}
                    >{step2Num}</span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                      {hasUnits
                        ? <>{unitLabel} {isObj && <strong style={{ color: 'var(--text)' }}>Curricular</strong>}{hasActTypes ? ' y tipo de actividad' : ''}</>
                        : 'Tipo de actividad'
                      }
                    </span>
                    {filtersLoading && <span className="text-[10px] ml-1" style={{ color: 'var(--muted)' }}>cargando…</span>}
                  </div>
                  {hasUnits && hasActTypes && (
                    <span className="text-xs font-medium self-center" style={{ color: 'var(--muted)' }}>Tipo de actividad</span>
                  )}
                </div>

                <div className="grid gap-2" style={{ gridTemplateColumns: hasUnits && hasActTypes ? '2fr 1fr' : '1fr' }}>
                  {hasUnits && (
                    <div className="relative">
                      <select
                        value={unitId ?? ''}
                        onChange={(e) => { setUnitId(e.target.value ? +e.target.value : undefined); setPage(1); }}
                        className="w-full pl-3 pr-9 rounded-xl outline-none appearance-none"
                        style={{
                          background: unitId ? 'rgba(124,58,237,0.15)' : 'var(--bg)',
                          border: `1px solid ${unitId ? 'rgba(124,58,237,0.45)' : 'var(--border)'}`,
                          color: unitId ? '#c4b5fd' : 'var(--muted)',
                          height: 36, minHeight: 36,
                        }}
                      >
                        <option value="" style={{ color: '#1e0d38', background: '#e9e0f7' }}>{allUnitsText}</option>
                        {availUnits.map(u => (
                          <option key={u.id} value={u.id} style={{ color: '#1e0d38', background: '#e9e0f7' }}>
                            {u.name}{u.oaDescription ? (() => { const desc = u.oaDescription!.replace(/^\d+\s+/, ''); return `: ${desc.length > 55 ? desc.slice(0, 55) + '…' : desc}`; })() : ''}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--muted)' }} />
                    </div>
                  )}
                  {hasActTypes && (
                    <div className="relative">
                      <select
                        value={activityType}
                        onChange={(e) => { setActivityType(e.target.value); setPage(1); }}
                        className="w-full pl-3 pr-9 rounded-xl outline-none appearance-none"
                        style={{
                          background: activityType ? 'rgba(124,58,237,0.15)' : 'var(--bg)',
                          border: `1px solid ${activityType ? 'rgba(124,58,237,0.45)' : 'var(--border)'}`,
                          color: activityType ? '#c4b5fd' : 'var(--muted)',
                          height: 36, minHeight: 36,
                        }}
                      >
                        <option value="" style={{ color: '#1e0d38', background: '#e9e0f7' }}>Todos los tipos</option>
                        {availActTypes.map(t => <option key={t} value={t} style={{ color: '#1e0d38', background: '#e9e0f7' }}>{t}</option>)}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--muted)' }} />
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="border-t px-3 py-1.5" style={{ borderColor: 'var(--border)' }}>
              <SearchBar
                onSearch={(q) => { setSearch(q); setPage(1); }}
                placeholder={`Buscar en ${subject?.name || 'esta asignatura'}...`}
              />
            </div>
          </div>
        );
      })()}

      {/* ── Grid de Recursos ────────────────────────────────────────── */}
      {loading ? (
        <GridSkeleton count={8} />
      ) : resources.length === 0 ? (
        <div className="py-16 text-center" style={{ color: 'var(--muted)' }}>
          <p className="text-4xl mb-3">📭</p>
          <p className="text-lg font-semibold text-white mb-1">
            {hasActiveFilters ? 'Sin resultados para estos filtros' : 'Sin recursos disponibles'}
          </p>
          <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
            {hasActiveFilters ? 'Intenta cambiar o limpiar los filtros aplicados.' : 'Esta asignatura aún no tiene recursos cargados.'}
          </p>
          {hasActiveFilters && (
            <button
              onClick={reset}
              className="px-5 rounded-xl font-semibold text-sm"
              style={{ background: 'var(--purple)', color: '#fff', height: 44 }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-5">
          {resources.map(r => (
            <ResourceCard key={r.id} resource={r} onClick={() => setSelected(r)} compact />
          ))}
        </div>
      )}

      {/* ── Paginación ──────────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
            className="flex items-center justify-center rounded-xl disabled:opacity-30 hover:bg-white/5 transition-colors"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', width: 42, height: 42 }}
          >
            <ChevronLeft size={18} />
          </button>

          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
            const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
            return (
              <button
                key={p}
                onClick={() => setPage(p)}
                className="flex items-center justify-center rounded-xl text-sm font-semibold transition-colors"
                style={{
                  width: 42,
                  height: 42,
                  background: p === page ? 'var(--purple)' : 'var(--card)',
                  color: p === page ? '#fff' : 'var(--muted)',
                  border: `1px solid ${p === page ? 'rgba(124,58,237,0.5)' : 'var(--border)'}`,
                }}
              >
                {p}
              </button>
            );
          })}

          <button
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}
            className="flex items-center justify-center rounded-xl disabled:opacity-30 hover:bg-white/5 transition-colors"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', width: 42, height: 42 }}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {selected && <ResourceModal resource={selected} onClose={() => setSelected(null)} />}

      {showSuggestion && (
        <SuggestionModal
          subjects={allSubjects}
          defaultSubjectId={subject?.id}
          defaultSubjectName={subject?.name}
          onClose={() => setShowSuggestion(false)}
        />
      )}
    </div>
  );
}
