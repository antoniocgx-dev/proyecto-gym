(function (raiz) {
  'use strict';
  const SIL = '#243027', ON = '#5CFF2A';
  const CUERPO = {
    frente: {
      forma: '<ellipse cx="60" cy="22" rx="13" ry="16"/><path d="M40 50Q60 44 80 50Q96 54 94 70L88 116Q86 132 84 140L36 140Q34 132 32 116L26 70Q24 54 40 50Z"/>' +
        '<path d="M36 56L26 96L22 134M84 56L94 96L98 134" fill="none" stroke-width="14"/>' +
        '<path d="M48 140L46 196L46 238M72 140L74 196L74 238" fill="none" stroke-width="18"/>',
      musculos: {
        pecho: ['<ellipse cx="47" cy="72" rx="12" ry="9"/>', '<ellipse cx="73" cy="72" rx="12" ry="9"/>'],
        hombros: ['<circle cx="34" cy="58" r="9"/>', '<circle cx="86" cy="58" r="9"/>'],
        biceps: ['<ellipse cx="32" cy="74" rx="5" ry="12" transform="rotate(-12 32 74)"/>', '<ellipse cx="88" cy="74" rx="5" ry="12" transform="rotate(12 88 74)"/>'],
        antebrazos: ['<ellipse cx="24" cy="116" rx="5" ry="13" transform="rotate(8 24 116)"/>', '<ellipse cx="96" cy="116" rx="5" ry="13" transform="rotate(-8 96 116)"/>'],
        abdomen: ['<rect x="50" y="86" width="8" height="42" rx="3"/>', '<rect x="62" y="86" width="8" height="42" rx="3"/>'],
        aductores: ['<ellipse cx="54" cy="172" rx="4" ry="24"/>', '<ellipse cx="66" cy="172" rx="4" ry="24"/>'],
        cuadriceps: ['<ellipse cx="44" cy="172" rx="9" ry="27"/>', '<ellipse cx="76" cy="172" rx="9" ry="27"/>'],
        cuello: ['<rect x="54" y="34" width="12" height="10" rx="3"/>']
      }
    },
    espalda: {
      forma: '<ellipse cx="60" cy="22" rx="13" ry="16"/><path d="M40 50Q60 44 80 50Q96 54 94 70L88 116Q86 132 84 140L36 140Q34 132 32 116L26 70Q24 54 40 50Z"/>' +
        '<path d="M36 56L26 96L22 134M84 56L94 96L98 134" fill="none" stroke-width="14"/>' +
        '<path d="M48 140L46 196L46 238M72 140L74 196L74 238" fill="none" stroke-width="18"/>',
      musculos: {
        trapecio: ['<polygon points="44,46 60,38 76,46 74,74 60,82 46,74"/>'],
        espalda: ['<path d="M42 60L34 74Q30 100 40 128L56 120Q54 92 56 70Z"/>', '<path d="M78 60L86 74Q90 100 80 128L64 120Q66 92 64 70Z"/>'],
        triceps: ['<ellipse cx="30" cy="78" rx="7" ry="19" transform="rotate(-12 30 78)"/>', '<ellipse cx="90" cy="78" rx="7" ry="19" transform="rotate(12 90 78)"/>'],
        gluteos: ['<path d="M38 136Q60 128 82 136Q86 152 60 160Q34 152 38 136Z"/>'],
        isquios: ['<ellipse cx="44" cy="184" rx="8" ry="24"/>', '<ellipse cx="76" cy="184" rx="8" ry="24"/>'],
        pantorrillas: ['<ellipse cx="46" cy="222" rx="7" ry="16"/>', '<ellipse cx="74" cy="222" rx="7" ry="16"/>']
      }
    }
  };
  const VISTA = {
    pecho: 'frente', hombros: 'frente', biceps: 'frente', antebrazos: 'frente', abdomen: 'frente',
    aductores: 'frente', cuadriceps: 'frente', cuello: 'frente', cuerpo: 'frente',
    trapecio: 'espalda', espalda: 'espalda', triceps: 'espalda', gluteos: 'espalda',
    isquios: 'espalda', pantorrillas: 'espalda'
  };
  const CARDIO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2-4 3 8 2-4h7"/></svg>';
  function cuerpo(grupo) {
    const vista = CUERPO[VISTA[grupo] || 'frente'];
    const resaltado = vista.musculos[grupo] || [];
    const marcas = resaltado.length ? '<g fill="' + ON + '">' + resaltado.join('') + '</g>' : '';
    return '<svg viewBox="0 0 120 250" role="img" aria-hidden="true"><g fill="' + SIL + '" stroke="' + SIL + '" stroke-linecap="round" stroke-linejoin="round">' + vista.forma + '</g>' + marcas + '</svg>';
  }
  function icono(grupo) {
    if (grupo === 'cardio') return CARDIO;
    return cuerpo(grupo);
  }
  const GRUPOS_CON_FIGURA = Object.keys(VISTA);
  const API = { icono, cuerpo, GRUPOS_CON_FIGURA, VISTA };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.GymIconos = API;
})(typeof window !== 'undefined' ? window : globalThis);
