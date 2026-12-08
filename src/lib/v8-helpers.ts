'use client';

import { createElement, Fragment, type ReactNode } from 'react';

export const STAGE_WIDTH = 1350;
export const STAGE_HEIGHT = 760;

export const TIPO_COLOR_VAR: Record<string, string> = {
  'Introductoria': 'var(--t-intro)',
  'De desarrollo': 'var(--t-desarrollo)',
  'De cierre': 'var(--t-cierre)',
  'Herramienta': 'var(--t-herramienta)',
};

export function getTipoColorVar(activityType?: string | null): string {
  if (!activityType) return 'var(--t-herramienta)';
  const first = activityType.split(',')[0].trim();
  return TIPO_COLOR_VAR[first] || 'var(--t-herramienta)';
}

export function getPrimaryActivityType(activityType?: string | null): string {
  if (!activityType) return '';
  return activityType.split(',')[0].trim();
}

export function formatMiles(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function normalizeText(s: string): string {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function highlightQuery(text: string, query?: string): ReactNode {
  if (!query || !query.trim()) return text;
  const q = query.trim();
  const idx = normalizeText(text).indexOf(normalizeText(q));
  if (idx < 0) return text;
  return createElement(
    Fragment,
    null,
    text.slice(0, idx),
    createElement('mark', { className: 'wv-marca' }, text.slice(idx, idx + q.length)),
    text.slice(idx + q.length),
  );
}

const IMG_BASE = process.env.NEXT_PUBLIC_IMG_BASE || '';

export function resolveImgUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('/')) return url;
  return IMG_BASE + url;
}

export function isProxiableUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

// Secondary accent color for subject module gradient
const SUBJECT_SECONDARY_PALETTE: Record<string, string> = {
  matematicas: '#38bdf8',
  matematica: '#38bdf8',
  lenguaje: '#ff8a3d',
  ciencias: '#7bd389',
  historia: '#ffc629',
  ingles: '#5b8def',
  artes: '#ff6bd6',
  musica: '#a78bfa',
  tecnologia: '#38bdf8',
  orientacion: '#f472b6',
};

export function getSubjectColors(slug?: string | null, color?: string | null): { c: string; c2: string } {
  const c = color || '#5b8def';
  const s = normalizeText(slug || '');
  for (const [key, val] of Object.entries(SUBJECT_SECONDARY_PALETTE)) {
    if (s.includes(key)) return { c, c2: val };
  }
  return { c, c2: '#a78bfa' };
}

// Course ordering & clean short/long labels for Chilean curriculum
interface CourseMeta {
  order: number;
  short: string;
  long: string;
}

const COURSE_MAP: Record<string, CourseMeta> = {
  'prekinder': { order: 0, short: 'PK', long: 'Prekínder' },
  'kinder': { order: 0.5, short: 'K', long: 'Kínder' },
  'primero': { order: 1, short: '1°', long: '1° básico' },
  '1': { order: 1, short: '1°', long: '1° básico' },
  '1°': { order: 1, short: '1°', long: '1° básico' },
  '1° basico': { order: 1, short: '1°', long: '1° básico' },
  '1 basico': { order: 1, short: '1°', long: '1° básico' },
  'primero basico': { order: 1, short: '1°', long: '1° básico' },
  'segundo': { order: 2, short: '2°', long: '2° básico' },
  '2': { order: 2, short: '2°', long: '2° básico' },
  '2°': { order: 2, short: '2°', long: '2° básico' },
  '2° basico': { order: 2, short: '2°', long: '2° básico' },
  '2 basico': { order: 2, short: '2°', long: '2° básico' },
  'segundo basico': { order: 2, short: '2°', long: '2° básico' },
  'tercero': { order: 3, short: '3°', long: '3° básico' },
  '3': { order: 3, short: '3°', long: '3° básico' },
  '3°': { order: 3, short: '3°', long: '3° básico' },
  '3° basico': { order: 3, short: '3°', long: '3° básico' },
  '3 basico': { order: 3, short: '3°', long: '3° básico' },
  'tercero basico': { order: 3, short: '3°', long: '3° básico' },
  'cuarto': { order: 4, short: '4°', long: '4° básico' },
  '4': { order: 4, short: '4°', long: '4° básico' },
  '4°': { order: 4, short: '4°', long: '4° básico' },
  '4° basico': { order: 4, short: '4°', long: '4° básico' },
  '4 basico': { order: 4, short: '4°', long: '4° básico' },
  'cuarto basico': { order: 4, short: '4°', long: '4° básico' },
  'quinto': { order: 5, short: '5°', long: '5° básico' },
  '5': { order: 5, short: '5°', long: '5° básico' },
  '5°': { order: 5, short: '5°', long: '5° básico' },
  '5° basico': { order: 5, short: '5°', long: '5° básico' },
  '5 basico': { order: 5, short: '5°', long: '5° básico' },
  'quinto basico': { order: 5, short: '5°', long: '5° básico' },
  'sexto': { order: 6, short: '6°', long: '6° básico' },
  '6': { order: 6, short: '6°', long: '6° básico' },
  '6°': { order: 6, short: '6°', long: '6° básico' },
  '6° basico': { order: 6, short: '6°', long: '6° básico' },
  '6 basico': { order: 6, short: '6°', long: '6° básico' },
  'sexto basico': { order: 6, short: '6°', long: '6° básico' },
  'septimo': { order: 7, short: '7°', long: '7° básico' },
  '7': { order: 7, short: '7°', long: '7° básico' },
  '7°': { order: 7, short: '7°', long: '7° básico' },
  '7° basico': { order: 7, short: '7°', long: '7° básico' },
  '7 basico': { order: 7, short: '7°', long: '7° básico' },
  'septimo basico': { order: 7, short: '7°', long: '7° básico' },
  'octavo': { order: 8, short: '8°', long: '8° básico' },
  '8': { order: 8, short: '8°', long: '8° básico' },
  '8°': { order: 8, short: '8°', long: '8° básico' },
  '8° basico': { order: 8, short: '8°', long: '8° básico' },
  '8 basico': { order: 8, short: '8°', long: '8° básico' },
  'octavo basico': { order: 8, short: '8°', long: '8° básico' },
  'i m': { order: 9, short: 'I M', long: 'I medio' },
  'i medio': { order: 9, short: 'I M', long: 'I medio' },
  '1° medio': { order: 9, short: 'I M', long: 'I medio' },
  '1 medio': { order: 9, short: 'I M', long: 'I medio' },
  'primero medio': { order: 9, short: 'I M', long: 'I medio' },
  'ii m': { order: 10, short: 'II M', long: 'II medio' },
  'ii medio': { order: 10, short: 'II M', long: 'II medio' },
  '2° medio': { order: 10, short: 'II M', long: 'II medio' },
  '2 medio': { order: 10, short: 'II M', long: 'II medio' },
  'segundo medio': { order: 10, short: 'II M', long: 'II medio' },
  'iii m': { order: 11, short: 'III M', long: 'III medio' },
  'iii medio': { order: 11, short: 'III M', long: 'III medio' },
  '3° medio': { order: 11, short: 'III M', long: 'III medio' },
  '3 medio': { order: 11, short: 'III M', long: 'III medio' },
  'tercero medio': { order: 11, short: 'III M', long: 'III medio' },
  'iv m': { order: 12, short: 'IV M', long: 'IV medio' },
  'iv medio': { order: 12, short: 'IV M', long: 'IV medio' },
  '4° medio': { order: 12, short: 'IV M', long: 'IV medio' },
  '4 medio': { order: 12, short: 'IV M', long: 'IV medio' },
  'cuarto medio': { order: 12, short: 'IV M', long: 'IV medio' },
};

export function getCourseMeta(course: string): CourseMeta {
  const key = normalizeText(course.trim()).replace(/\s+/g, ' ');
  return COURSE_MAP[key] || { order: 99, short: course.trim(), long: course.trim() };
}

export function sortCoursesV8(courses: string[]): string[] {
  return [...courses].sort((a, b) => {
    const ma = getCourseMeta(a);
    const mb = getCourseMeta(b);
    if (ma.order !== mb.order) return ma.order - mb.order;
    return a.localeCompare(b, 'es');
  });
}

// Geometric SVG fallback thumbnail (exact v8 aesthetic when a resource/slide lacks imageUrl)
const MOTIFS: Record<string, string[]> = {
  matematicas: ['<circle cx="0" cy="0" r="40"/>', '<rect x="-34" y="-34" width="68" height="68" rx="10"/>', '<path d="M-42 34 L0 -40 L42 34 Z"/>', '<path d="M-30 0 H30 M0 -30 V30"/>'],
  lenguaje: ['<path d="M-44 -30 Q0 -44 0 -30 Q0 -44 44 -30 V34 Q0 20 0 34 Q0 20 -44 34 Z M0 -30 V34"/>', '<path d="M-40 -24 H40 M-40 -8 H30 M-40 8 H40 M-40 24 H18"/>', '<path d="M-40 -30 H40 V16 H-6 L-24 34 V16 H-40 Z"/>'],
  ciencias: ['<ellipse rx="46" ry="16"/><ellipse rx="46" ry="16" transform="rotate(60)"/><ellipse rx="46" ry="16" transform="rotate(-60)"/><circle r="7"/>', '<path d="M-12 -40 H12 M-8 -40 V-8 L-34 34 H34 L8 -8 V-40"/>', '<circle r="38"/><circle r="24"/>'],
  historia: ['<circle r="42"/><ellipse rx="18" ry="42"/><path d="M-42 0 H42 M-36 -20 H36 M-36 20 H36"/>', '<path d="M-48 34 L-14 -26 L4 6 L18 -12 L48 34 Z"/>', '<circle r="40"/><path d="M0 -30 L10 0 L0 30 L-10 0 Z"/>'],
  ingles: ['<path d="M-40 -30 H40 V16 H-6 L-24 34 V16 H-40 Z"/>', '<circle cx="-16" cy="0" r="22"/><circle cx="20" cy="-6" r="16"/>'],
  artes: ['<circle cx="-16" cy="-10" r="26"/><circle cx="16" cy="-10" r="26"/><circle cx="0" cy="16" r="26"/>', '<path d="M-44 20 C-20 -40 20 40 44 -20"/>'],
  musica: ['<circle cx="-16" cy="24" r="12"/><circle cx="26" cy="16" r="12"/><path d="M-4 24 V-30 L38 -38 V16"/>', '<path d="M-48 0 Q-36 -30 -24 0 T0 0 T24 0 T48 0"/>'],
};

function seededRand(seed: number) {
  let x = seed * 9301 + 49297;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}

export function buildFallbackThumbSrc(
  slug: string | undefined,
  color: string | undefined,
  seed: number,
  isClaro: boolean,
  w = 480,
  h = 240,
): string {
  const { c, c2 } = getSubjectColors(slug, color);
  const sNorm = normalizeText(slug || '');
  let mot = MOTIFS.matematicas;
  for (const [k, v] of Object.entries(MOTIFS)) {
    if (sNorm.includes(k)) { mot = v; break; }
  }
  const r = seededRand(seed + 7);
  const cx = w * (0.55 + r() * 0.3);
  const cy = h * (0.3 + r() * 0.4);
  let g = '';
  for (let i = 0; i < 3; i++) {
    const m = mot[Math.floor(r() * mot.length)];
    const sc = (h / 120) * (0.7 + r() * 0.9);
    const x = w * (0.42 + r() * 0.5);
    const y = h * (0.2 + r() * 0.6);
    const rot = Math.round(r() * 50 - 25);
    g += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot}) scale(${sc.toFixed(2)})" opacity="${(0.28 + r() * 0.36).toFixed(2)}">${m}</g>`;
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${isClaro ? '#fbf8ff' : '#2c1058'}"/><stop offset="1" stop-color="${isClaro ? '#e9e0f7' : '#180736'}"/></linearGradient>` +
    `<radialGradient id="a" cx="${(cx / w).toFixed(2)}" cy="${(cy / h).toFixed(2)}" r=".75"><stop offset="0" stop-color="${c}" stop-opacity="${isClaro ? '.35' : '.55'}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="b" cx="${(0.1 + r() * 0.3).toFixed(2)}" cy="1" r=".8"><stop offset="0" stop-color="${c2}" stop-opacity="${isClaro ? '.28' : '.45'}"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#b)"/><rect width="100%" height="100%" fill="url(#a)"/>` +
    `<g fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${g}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
}

export function buildFallbackThumbBg(
  slug: string | undefined,
  color: string | undefined,
  seed: number,
  isClaro: boolean,
  w = 480,
  h = 240,
): string {
  return `url("${buildFallbackThumbSrc(slug, color, seed, isClaro, w, h)}")`;
}
