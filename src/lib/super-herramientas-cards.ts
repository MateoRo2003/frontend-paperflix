export interface SuperToolCard {
  n: string;
  c: 'orange' | 'pink' | 'gold' | 'teal' | 'purple' | 'green' | 'blue' | 'mesa';
  art: string;
  ic: string;
  t: string;
  d: string;
}

export const SUPER_TOOL_COLORS: Record<SuperToolCard['c'], string> = {
  orange: '#ff9f1c',
  pink: '#ff6b9d',
  gold: '#ffc629',
  teal: '#4ecdc4',
  purple: '#a78bfa',
  green: '#7bd389',
  blue: '#5b8def',
  mesa: '#e879f9',
};

export const SUPER_TOOL_CARDS: SuperToolCard[] = [
  {
    "n": "Semáforo de ruido",
    "c": "orange",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"66\" y=\"20\" width=\"68\" height=\"160\" rx=\"30\"></rect><circle cx=\"100\" cy=\"58\" r=\"18\"></circle><circle cx=\"100\" cy=\"100\" r=\"18\"></circle><circle cx=\"100\" cy=\"142\" r=\"18\"></circle><path d=\"M40 100h-14M174 100h14M46 62l-12-7M154 62l12-7M46 138l-12 7M154 138l12 7\"></path></svg>",
    "ic": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"  aria-hidden=\"true\"><path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\"></path><path d=\"M16 9a5 5 0 0 1 0 6\"></path><path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\"></path></svg>",
    "t": "Semáforo de ruido",
    "d": "Mide el volumen de la sala y avisa cuando hay que bajar la voz."
  },
  {
    "n": "Ruleta de preguntas",
    "c": "pink",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"100\" cy=\"100\" r=\"72\"></circle><circle cx=\"100\" cy=\"100\" r=\"16\"></circle><path d=\"M116.0 100.0L172.0 100.0M84.0 100.0L28.0 100.0\"></path><path d=\"M113.9 108.0L162.4 136.0M86.1 92.0L37.6 64.0\"></path><path d=\"M108.0 113.9L136.0 162.4M92.0 86.1L64.0 37.6\"></path><path d=\"M100.0 116.0L100.0 172.0M100.0 84.0L100.0 28.0\"></path><path d=\"M92.0 113.9L64.0 162.4M108.0 86.1L136.0 37.6\"></path><path d=\"M86.1 108.0L37.6 136.0M113.9 92.0L162.4 64.0\"></path><path d=\"M174 100l26-15v30z\"></path></svg>",
    "ic": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"  aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"></path><path d=\"M12 17h.01\"></path></svg>",
    "t": "Ruleta de preguntas",
    "d": "Sortea un tipo de pregunta al azar para dinamizar la clase."
  },
  {
    "n": "Ruleta de número de lista",
    "c": "gold",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"100\" cy=\"100\" r=\"72\"></circle><circle cx=\"100\" cy=\"100\" r=\"16\"></circle><path d=\"M116.0 100.0L172.0 100.0M84.0 100.0L28.0 100.0\"></path><path d=\"M114.8 106.1L166.5 127.6M85.2 93.9L33.5 72.4\"></path><path d=\"M111.3 111.3L150.9 150.9M88.7 88.7L49.1 49.1\"></path><path d=\"M106.1 114.8L127.6 166.5M93.9 85.2L72.4 33.5\"></path><path d=\"M100.0 116.0L100.0 172.0M100.0 84.0L100.0 28.0\"></path><path d=\"M93.9 114.8L72.4 166.5M106.1 85.2L127.6 33.5\"></path><path d=\"M88.7 111.3L49.1 150.9M111.3 88.7L150.9 49.1\"></path><path d=\"M85.2 106.1L33.5 127.6M114.8 93.9L166.5 72.4\"></path><path d=\"M174 100l26-15v30z\"></path></svg>",
    "ic": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"  aria-hidden=\"true\"><path d=\"M11 5h10\"></path><path d=\"M11 12h10\"></path><path d=\"M11 19h10\"></path><path d=\"M4 4h1v5\"></path><path d=\"M4 9h2\"></path><path d=\"M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02\"></path></svg>",
    "t": "Ruleta de alumnos",
    "d": "Elige al azar a un estudiante por su número de lista."
  },
  {
    "n": "Dados",
    "c": "teal",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"26\" y=\"58\" width=\"82\" height=\"82\" rx=\"16\"></rect><circle cx=\"50\" cy=\"82\" r=\"6\"></circle><circle cx=\"84\" cy=\"116\" r=\"6\"></circle><circle cx=\"67\" cy=\"99\" r=\"6\"></circle><rect x=\"112\" y=\"86\" width=\"62\" height=\"62\" rx=\"13\"></rect><circle cx=\"131\" cy=\"105\" r=\"5\"></circle><circle cx=\"155\" cy=\"129\" r=\"5\"></circle></svg>",
    "ic": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"  aria-hidden=\"true\"><rect width=\"12\" height=\"12\" x=\"2\" y=\"10\" rx=\"2\" ry=\"2\"></rect><path d=\"m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6\"></path><path d=\"M6 18h.01\"></path><path d=\"M10 14h.01\"></path><path d=\"M15 6h.01\"></path><path d=\"M18 9h.01\"></path></svg>",
    "t": "Dados",
    "d": "Tira uno o más dados en pantalla para juegos y dinámicas."
  },
  {
    "n": "Puntos de participación",
    "c": "purple",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M70 32h60v28a30 30 0 0 1-60 0z\"></path><path d=\"M70 40H50v9a22 22 0 0 0 22 22M130 40h20v9a22 22 0 0 1-22 22\"></path><path d=\"M100 90v22M84 126h32M92 112h16l4 14H88z\"></path><rect x=\"28\" y=\"146\" width=\"42\" height=\"34\" rx=\"5\"></rect><rect x=\"79\" y=\"130\" width=\"42\" height=\"50\" rx=\"5\"></rect><rect x=\"130\" y=\"156\" width=\"42\" height=\"24\" rx=\"5\"></rect></svg>",
    "ic": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"  aria-hidden=\"true\"><path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\"></path><circle cx=\"12\" cy=\"8\" r=\"6\"></circle></svg>",
    "t": "Puntos de participación",
    "d": "Lleva el conteo de puntos de participación en tiempo real."
  },
  {
    "n": "Votos y alternativas",
    "c": "green",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"26\" y=\"112\" width=\"34\" height=\"62\" rx=\"8\"></rect><rect x=\"72\" y=\"72\" width=\"34\" height=\"102\" rx=\"8\"></rect><rect x=\"118\" y=\"94\" width=\"34\" height=\"80\" rx=\"8\"></rect><path d=\"M26 174h148\"></path><path d=\"M150 44l14 14 26-30\"></path></svg>",
    "ic": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"  aria-hidden=\"true\"><path d=\"m9 12 2 2 4-4\"></path><path d=\"M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z\"></path><path d=\"M22 19H2\"></path></svg>",
    "t": "Votos y alternativas",
    "d": "Vota entre alternativas y muestra el resultado al instante."
  },
  {
    "n": "Cronómetro",
    "c": "blue",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"100\" cy=\"112\" r=\"62\"></circle><circle cx=\"100\" cy=\"112\" r=\"50\"></circle><path d=\"M100 112V74M100 112l26 20\"></path><path d=\"M82 34h36M100 34v16\"></path><path d=\"M146 56l16-16\"></path><path d=\"M100 62v8M150 112h-8M100 162v-8M50 112h8\"></path></svg>",
    "ic": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"  aria-hidden=\"true\"><line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"></line><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"></line><circle cx=\"12\" cy=\"14\" r=\"8\"></circle></svg>",
    "t": "Timer y cronómetro",
    "d": "Cuenta regresiva o tiempo libre, proyectado en grande."
  },
  {
    "n": "Mesa de sonidos",
    "c": "mesa",
    "art": "<svg class=\"wv-tc-art\" viewBox=\"0 0 200 200\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"22\" y=\"40\" width=\"156\" height=\"124\" rx=\"18\"/><line x1=\"56\" y1=\"66\" x2=\"56\" y2=\"140\"/><line x1=\"88\" y1=\"66\" x2=\"88\" y2=\"140\"/><line x1=\"120\" y1=\"66\" x2=\"120\" y2=\"140\"/><line x1=\"152\" y1=\"66\" x2=\"152\" y2=\"140\"/><rect x=\"46\" y=\"112\" width=\"20\" height=\"12\" rx=\"4\"/><rect x=\"78\" y=\"80\" width=\"20\" height=\"12\" rx=\"4\"/><rect x=\"110\" y=\"100\" width=\"20\" height=\"12\" rx=\"4\"/><rect x=\"142\" y=\"74\" width=\"20\" height=\"12\" rx=\"4\"/></svg>",
    "ic": "<svg aria-hidden=\"true\" class=\"h-6 w-6 lucide lucide-audio-lines\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"\n> <path d=\"M2 10v3\" /> <path d=\"M6 6v11\" /> <path d=\"M10 3v18\" /> <path d=\"M14 8v7\" /> <path d=\"M18 5v13\" /> <path d=\"M22 10v3\" /> </svg>",
    "t": "Mesa de sonidos",
    "d": "Efectos para celebrar y sonidos de fondo para concentrarse."
  }
];
