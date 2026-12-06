'use client';
import { createPortal } from 'react-dom';
import { useState, useEffect, useRef, type CSSProperties } from 'react';
import {
  X,
  Send,
  CheckCircle,
  Lightbulb,
  Loader2,
  Sparkles,
  Check,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { createSuggestion, aiFillResource } from '@/lib/api';
import { Subject } from '@/types';
import { useStage } from '@/contexts/StageContext';
import { SubjectIcon } from '@/components/SubjectIcon';
import VirtualKeyboard from '@/components/VirtualKeyboard';
import { getCourseMeta, getTipoColorVar } from '@/lib/v8-helpers';

const ACTIVITY_TYPES = ['Introductoria', 'De desarrollo', 'De cierre', 'Herramienta'];
const COURSES = ['Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo', 'I medio', 'II medio', 'III medio', 'IV medio'];

type V8KbField = 'title' | 'description' | 'teacherName' | 'notes';

interface Props {
  subjects: Subject[];
  defaultSubjectId?: number;
  defaultSubjectName?: string;
  onClose: () => void;
}

export default function SuggestionModal({ subjects, defaultSubjectId, defaultSubjectName, onClose }: Props) {
  const { isStage, portalContainer } = useStage();
  const [form, setForm] = useState({
    title:        '',
    linkUrl:      '',
    description:  '',
    subjectId:    defaultSubjectId ? String(defaultSubjectId) : '',
    subjectName:  defaultSubjectName ?? '',
    course:       '',
    activityType: '',
    teacherName:  '',
    notes:        '',
  });
  const [saving, setSaving]                   = useState(false);
  const [sent, setSent]                       = useState(false);
  const [error, setError]                     = useState('');
  const [aiFilling, setAiFilling]             = useState(false);
  const [aiFields, setAiFields]               = useState<Set<string>>(new Set());
  const [aiActSuggestion, setAiActSuggestion] = useState('');

  // v8 dropdown & virtual keyboard state
  const [openDrop, setOpenDrop] = useState<'asig' | 'curso' | null>(null);
  const [kbField, setKbField]   = useState<V8KbField | null>(null);
  const asigDropRef = useRef<HTMLDivElement>(null);
  const cursoDropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openDrop) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        (!asigDropRef.current || !asigDropRef.current.contains(target)) &&
        (!cursoDropRef.current || !cursoDropRef.current.contains(target))
      ) {
        setOpenDrop(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [openDrop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !kbField) onClose();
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
  }, [isStage, kbField, onClose]);

  async function handleAiFill() {
    const url = form.linkUrl.trim();
    if (!url) return;
    setAiFilling(true);
    setAiFields(new Set());
    setAiActSuggestion('');
    setError('');
    try {
      const data = await aiFillResource({ url });
      const filled = new Set<string>();
      setForm(prev => {
        const next = { ...prev };
        if (data.title)       { next.title       = data.title;       filled.add('title'); }
        if (data.description) { next.description = data.description; filled.add('description'); }
        if (data.activityTypeSuggestion && !prev.activityType && ACTIVITY_TYPES.includes(data.activityTypeSuggestion)) {
          next.activityType = data.activityTypeSuggestion;
        }
        return next;
      });
      setAiFields(filled);
      if (data.activityTypeSuggestion) setAiActSuggestion(data.activityTypeSuggestion);
    } catch {
      setError('No se pudo analizar con IA. Intenta de nuevo.');
    } finally {
      setAiFilling(false);
    }
  }

  function set(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!form.title.trim()) { setError('El título es obligatorio.'); return; }
    if (!form.linkUrl.trim()) { setError('La URL del recurso es obligatoria.'); return; }
    setError('');
    setSaving(true);
    try {
      const subjectName = form.subjectId
        ? subjects.find(s => s.id === +form.subjectId)?.name ?? form.subjectName
        : form.subjectName;

      await createSuggestion({
        title:        form.title.trim(),
        linkUrl:      form.linkUrl.trim(),
        description:  form.description.trim() || undefined,
        subjectId:    form.subjectId ? +form.subjectId : undefined,
        subjectName:  subjectName || undefined,
        course:       form.course || undefined,
        activityType: form.activityType || undefined,
        teacherName:  form.teacherName.trim() || undefined,
        notes:        form.notes.trim() || undefined,
      });
      setSent(true);
    } catch {
      setError('No se pudo enviar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  // ── v8 Desktop / WebView Suggestion Modal ────────────────────────────────
  if (isStage) {
    const selectedSubject = subjects.find((s) => String(s.id) === String(form.subjectId));
    const canSubmit = !!form.title.trim() && !!form.linkUrl.trim() && !saving;

    const kbMeta: Record<V8KbField, { placeholder: string }> = {
      title:       { placeholder: 'Ej: Video sobre fracciones – Khan Academy' },
      description: { placeholder: '¿De qué trata este recurso? ¿Para qué lo usarías?' },
      teacherName: { placeholder: 'Para saber quién lo sugirió' },
      notes:       { placeholder: 'Algo que el equipo deba saber' },
    };

    const renderTouchField = (field: V8KbField, placeholder: string, extraClass = '') => {
      const val = form[field];
      const focused = kbField === field;
      return (
        <button
          type="button"
          className={`wv-input ${extraClass}${val ? ' lleno' : ''}${focused ? ' foco' : ''}`}
          onClick={() => { setOpenDrop(null); setKbField(field); }}
        >
          {val || (focused ? '' : placeholder)}
          {focused && <span className="wv-caret" />}
        </button>
      );
    };

    return createPortal(
      <>
        <div
          className="wv-capa anim"
          onClick={(e) => {
            if (e.target === e.currentTarget && !kbField) onClose();
          }}
        >
          {sent ? (
            <div
              className="wv-modal chico"
              role="dialog"
              aria-label="Sugerencia enviada"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="wv-ok">
                <span className="wv-ok-ic">
                  <Check size={34} />
                </span>
                <b>¡Gracias por tu sugerencia!</b>
                <p>
                  El equipo de PaperFlix la revisará pronto y la sumará a la biblioteca si cumple los criterios.
                </p>
              </div>
              <div className="wv-modal-pie">
                <button type="button" className="wv-btn wv-btn-pri" onClick={onClose}>
                  Listo
                </button>
              </div>
            </div>
          ) : (
            <div
              className="wv-modal grande"
              role="dialog"
              aria-label="Sugerir un recurso"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="wv-modal-top">
                <div>
                  <h2>Sugerir un recurso</h2>
                  <p>
                    El equipo revisará tu sugerencia. Pega la URL y pulsa «Completar con IA» para llenar título y descripción.
                  </p>
                </div>
                <button type="button" className="wv-cerrar" onClick={onClose} aria-label="Cerrar">
                  <X size={18} />
                </button>
              </div>

              <div className="wv-modal-cuerpo">
                <div className="wv-form">
                  {/* URL + Completar con IA */}
                  <div className="wv-campo ancho">
                    <label>
                      URL del recurso <i>*</i>
                    </label>
                    <div className="wv-con-ia">
                      <input
                        type="url"
                        value={form.linkUrl}
                        onChange={(e) => set('linkUrl', e.target.value)}
                        placeholder="Pega o escribe la URL del recurso (https://...)"
                        className={`wv-input${form.linkUrl ? ' lleno' : ''}`}
                      />
                      <button
                        type="button"
                        className={`wv-btn${aiFilling ? ' cargando' : ''}`}
                        disabled={aiFilling || !form.linkUrl.trim()}
                        onClick={handleAiFill}
                      >
                        <Sparkles size={18} />
                        {aiFilling ? 'Completando…' : 'Completar con IA'}
                      </button>
                    </div>
                  </div>

                  {/* Título */}
                  <div className="wv-campo ancho">
                    <label>
                      Título del recurso <i>*</i>
                      {aiFields.has('title') && <span className="wv-opc">(completado con IA)</span>}
                    </label>
                    {renderTouchField('title', kbMeta.title.placeholder)}
                  </div>

                  {/* Descripción */}
                  <div className="wv-campo ancho">
                    <label>
                      Descripción breve
                      {aiFields.has('description') && <span className="wv-opc">(completado con IA)</span>}
                    </label>
                    {renderTouchField('description', kbMeta.description.placeholder, 'alto')}
                  </div>

                  {/* Asignatura */}
                  <div className="wv-campo">
                    <label>Asignatura</label>
                    <div
                      ref={asigDropRef}
                      className={`wv-drop${openDrop === 'asig' ? ' abierto' : ''}`}
                    >
                      <button
                        type="button"
                        className="wv-drop-btn"
                        onClick={() => setOpenDrop((d) => (d === 'asig' ? null : 'asig'))}
                      >
                        {selectedSubject ? (
                          <SubjectIcon icon={selectedSubject.icon} color="currentColor" size={17} fallback={selectedSubject.name.charAt(0)} />
                        ) : (
                          <Layers size={17} />
                        )}
                        <span className="wv-drop-lbl">
                          {selectedSubject?.name || 'Seleccionar asignatura'}
                        </span>
                        <ChevronDown className="wv-drop-flecha" size={16} />
                      </button>
                      {openDrop === 'asig' && (
                        <div className="wv-pop" role="listbox">
                          {subjects.map((s) => {
                            const active = String(s.id) === String(form.subjectId);
                            return (
                              <button
                                key={s.id}
                                type="button"
                                className={`wv-op${active ? ' on' : ''}`}
                                onClick={() => {
                                  setForm((f) => ({ ...f, subjectId: String(s.id), subjectName: s.name }));
                                  setOpenDrop(null);
                                }}
                              >
                                <SubjectIcon icon={s.icon} color="currentColor" size={18} fallback={s.name.charAt(0)} />
                                <span>{s.name}</span>
                                <Check className="wv-op-ok" size={16} />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Curso */}
                  <div className="wv-campo">
                    <label>Curso</label>
                    <div
                      ref={cursoDropRef}
                      className={`wv-drop${openDrop === 'curso' ? ' abierto' : ''}`}
                    >
                      <button
                        type="button"
                        className="wv-drop-btn"
                        onClick={() => setOpenDrop((d) => (d === 'curso' ? null : 'curso'))}
                      >
                        <Layers size={17} />
                        <span className="wv-drop-lbl">
                          {form.course ? getCourseMeta(form.course).long : 'Todos los niveles'}
                        </span>
                        <ChevronDown className="wv-drop-flecha" size={16} />
                      </button>
                      {openDrop === 'curso' && (
                        <div className="wv-pop" role="listbox">
                          <button
                            type="button"
                            className={`wv-op${!form.course ? ' on' : ''}`}
                            onClick={() => { set('course', ''); setOpenDrop(null); }}
                          >
                            <span>Todos los niveles</span>
                            <Check className="wv-op-ok" size={16} />
                          </button>
                          {COURSES.map((c) => {
                            const active = form.course === c;
                            return (
                              <button
                                key={c}
                                type="button"
                                className={`wv-op${active ? ' on' : ''}`}
                                onClick={() => { set('course', c); setOpenDrop(null); }}
                              >
                                <span>{getCourseMeta(c).long}</span>
                                <Check className="wv-op-ok" size={16} />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tipo de actividad */}
                  <div className="wv-campo ancho">
                    <label>
                      Tipo de actividad
                      {aiActSuggestion && (
                        <span className="wv-opc">· IA sugiere {aiActSuggestion}</span>
                      )}
                    </label>
                    <div className="wv-chips">
                      {ACTIVITY_TYPES.map((t) => {
                        const active = form.activityType === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            className={`wv-chip${active ? ' on' : ''}`}
                            style={{ '--c': getTipoColorVar(t) } as CSSProperties}
                            onClick={() => set('activityType', active ? '' : t)}
                          >
                            <i />
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Nombre + Comentarios */}
                  <div className="wv-campo">
                    <label>
                      Tu nombre <span className="wv-opc">(opcional)</span>
                    </label>
                    {renderTouchField('teacherName', kbMeta.teacherName.placeholder)}
                  </div>

                  <div className="wv-campo">
                    <label>
                      Comentarios adicionales para el admin <span className="wv-opc">(opcional)</span>
                    </label>
                    {renderTouchField('notes', kbMeta.notes.placeholder)}
                  </div>
                </div>

                {error && <p className="wv-error">⚠ {error}</p>}
              </div>

              <div className="wv-modal-pie">
                <button type="button" className="wv-btn wv-btn-txt" onClick={onClose}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="wv-btn wv-btn-pri"
                  disabled={!canSubmit}
                  onClick={() => handleSubmit()}
                >
                  <Send size={18} />
                  {saving ? 'Enviando…' : 'Enviar sugerencia'}
                </button>
              </div>
            </div>
          )}
        </div>

        {kbField && (
          <VirtualKeyboard
            value={form[kbField]}
            onChange={(val) => set(kbField, val)}
            onClose={() => setKbField(null)}
            placeholder={kbMeta[kbField].placeholder}
            mode="form"
            initialUpper={!form[kbField]}
          />
        )}
      </>,
      portalContainer || document.body,
    );
  }

  // ── Legacy SuggestionModal (mobile) ──────────────────────────────────────
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg rounded-2xl shadow-2xl flex flex-col"
        style={{ background: 'var(--card)', border: '1px solid var(--border)', maxHeight: '95dvh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b shrink-0" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245,197,24,0.15)' }}>
              <Lightbulb size={16} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">Sugerir un recurso</h2>
              <p className="text-[11px]" style={{ color: 'var(--muted)' }}>El equipo revisará tu sugerencia</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="icon-btn flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors"
            style={{ color: 'var(--muted)', width: 40, height: 40 }}
          >
            <X size={18} />
          </button>
        </div>

        {sent ? (
          <div className="flex flex-col items-center justify-center py-14 px-6 text-center gap-4">
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.15)' }}>
              <CheckCircle size={32} style={{ color: '#34d399' }} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-1">¡Gracias por tu sugerencia!</h3>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                El equipo de PaperFlix la revisará pronto y la agregarán a la plataforma si cumple los criterios.
              </p>
            </div>
            <button
              onClick={onClose}
              className="px-6 rounded-xl font-semibold text-sm"
              style={{ background: 'var(--accent)', color: '#1e0d38', height: 48 }}
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">

              <div>
                <label className="text-xs font-semibold mb-1.5 flex items-center gap-2" style={{ color: 'var(--muted)' }}>
                  Título del recurso *
                  {aiFields.has('title') && <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'rgba(124,58,237,0.2)', color: '#c4b5fd' }}>auto</span>}
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => set('title', e.target.value)}
                  placeholder="ej: Video sobre fracciones – Khan Academy"
                  className="w-full px-4 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--bg)', border: `1px solid ${aiFields.has('title') ? 'rgba(124,58,237,0.5)' : 'var(--border)'}`, color: 'var(--text)', height: 48 }}
                />
              </div>

              <div>
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--muted)' }}>
                  URL del recurso *
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={form.linkUrl}
                    onChange={e => set('linkUrl', e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-4 rounded-xl text-sm outline-none"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', height: 48 }}
                  />
                  <button
                    type="button"
                    disabled={aiFilling || !form.linkUrl.trim()}
                    onClick={handleAiFill}
                    className="flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold shrink-0 disabled:opacity-40 transition-all"
                    style={{ height: 48, background: 'rgba(245,197,24,0.12)', border: '1px solid rgba(245,197,24,0.4)', color: 'var(--accent)', whiteSpace: 'nowrap' }}
                    title="Rellena título y descripción usando IA"
                  >
                    {aiFilling ? <><Loader2 size={13} className="animate-spin" /> Analizando…</> : <>✨ IA</>}
                  </button>
                </div>
                <p className="text-[10px] mt-1" style={{ color: 'var(--muted)' }}>
                  Pega la URL y pulsa <b style={{ color: 'var(--accent)' }}>✨ IA</b> para completar título y descripción automáticamente.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold mb-1.5 flex items-center gap-2" style={{ color: 'var(--muted)' }}>
                  Descripción breve
                  {aiFields.has('description') && <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'rgba(124,58,237,0.2)', color: '#c4b5fd' }}>auto</span>}
                </label>
                <textarea
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  rows={2}
                  placeholder="¿De qué trata este recurso? ¿Para qué lo usarías?"
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none"
                  style={{ background: 'var(--bg)', border: `1px solid ${aiFields.has('description') ? 'rgba(124,58,237,0.5)' : 'var(--border)'}`, color: 'var(--text)' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--muted)' }}>Asignatura</label>
                  <select
                    value={form.subjectId}
                    onChange={e => set('subjectId', e.target.value)}
                    className="w-full px-3 rounded-xl text-sm outline-none"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', height: 48 }}
                  >
                    <option value="">Seleccionar...</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--muted)' }}>Curso</label>
                  <select
                    value={form.course}
                    onChange={e => set('course', e.target.value)}
                    className="w-full px-3 rounded-xl text-sm outline-none"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', height: 48 }}
                  >
                    <option value="">Todos</option>
                    {COURSES.slice(0, 8).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--muted)' }}>Tipo de actividad</label>
                {aiActSuggestion && (
                  <div className="flex items-center gap-2 mb-2 px-3 py-2 rounded-xl" style={{ background: 'rgba(245,197,24,0.08)', border: '1px solid rgba(245,197,24,0.25)' }}>
                    <span style={{ color: 'var(--accent)', fontSize: 13 }}>✨</span>
                    <span className="text-xs" style={{ color: 'var(--muted)' }}>IA sugiere:</span>
                    <button
                      type="button"
                      onClick={() => set('activityType', aiActSuggestion)}
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg transition-all hover:brightness-110"
                      style={{ background: 'rgba(245,197,24,0.15)', color: 'var(--accent)', border: '1px solid rgba(245,197,24,0.3)' }}
                    >
                      {aiActSuggestion}
                    </button>
                    <span className="text-[10px] ml-auto" style={{ color: 'var(--muted)' }}>clic para aplicar</span>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {ACTIVITY_TYPES.map(t => {
                    const isSuggested = aiActSuggestion === t && form.activityType !== t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => set('activityType', form.activityType === t ? '' : t)}
                        className="px-3 rounded-full text-xs font-medium transition-colors"
                        style={{
                          height: 36,
                          background: form.activityType === t ? 'var(--purple)' : isSuggested ? 'rgba(245,197,24,0.08)' : 'var(--bg)',
                          border: `1px solid ${form.activityType === t ? 'rgba(124,58,237,0.5)' : isSuggested ? 'rgba(245,197,24,0.35)' : 'var(--border)'}`,
                          color: form.activityType === t ? '#fff' : isSuggested ? 'var(--accent)' : 'var(--muted)',
                        }}
                      >
                        {t}
                        {isSuggested && <span className="ml-1" style={{ fontSize: 10 }}>✨</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--muted)' }}>
                    Tu nombre (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.teacherName}
                    onChange={e => set('teacherName', e.target.value)}
                    placeholder="Ej: Prof. González"
                    className="w-full px-4 rounded-xl text-sm outline-none"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', height: 48 }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'var(--muted)' }}>
                    Comentarios adicionales para el admin (opcional)
                  </label>
                  <textarea
                    value={form.notes}
                    onChange={e => set('notes', e.target.value)}
                    rows={2}
                    placeholder="¿Por qué crees que este recurso sería valioso?"
                    className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
                  />
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-400 flex items-center gap-1">
                  <span>⚠</span> {error}
                </p>
              )}
            </div>

            <div className="px-5 py-4 border-t shrink-0 flex justify-end gap-3" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={onClose}
                className="px-5 rounded-xl text-sm font-medium"
                style={{ color: 'var(--muted)', height: 48 }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 rounded-xl text-sm font-bold disabled:opacity-60 transition-all"
                style={{ background: 'var(--accent)', color: '#1e0d38', height: 48 }}
              >
                <Send size={15} />
                {saving ? 'Enviando...' : 'Enviar Sugerencia'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
