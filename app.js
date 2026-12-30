(function () {
  'use strict';
  const G = GymDatos, C = GymCatalogo, I = GymIconos, R = GymRutinas, S = GymSesiones, RS = GymResumen;
  const almacen = (function () { try { return window.localStorage; } catch (e) { return null; } })();
  let data = almacen ? G.cargar(almacen) : G.vacio();
  const ui = { vista: 'hoy', editando: null, buscando: false, query: '', modo: 'rutina', periodo: 'semana', desplaza: 0, creando: false, mesRegistro: null, diaSel: null, grupo: null, equipoF: null, cambiarIdx: null };
  const HOY = G.fechaISO(new Date());
  const EJ = new Map(C.EJERCICIOS.map(e => [e.id, e]));
  (data.ejercicios || []).forEach(e => EJ.set(e.id, e));
  const EQUIPOS = ['peso corporal', 'barra', 'mancuerna', 'polea', 'máquina', 'kettlebell', 'banda', 'otro'];
  const DIA_ETIQ = { lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado', domingo: 'Domingo' };
  const DIA_CORTO = { lunes: 'L', martes: 'M', miercoles: 'X', jueves: 'J', viernes: 'V', sabado: 'S', domingo: 'D' };
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const DIAS_JS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];

  const $ = (s) => document.querySelector(s);
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function guardar() { if (almacen) G.guardar(almacen, data); }
  function toast(t) {
    const el = $('#toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 2400);
  }
  function fechaLarga(iso) { const d = G.desdeISO(iso); return DIAS_JS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
  function figura(grupo) { return '<div class="fig">' + I.icono(grupo) + '</div>'; }
  function nombreEj(id) { const e = EJ.get(id); return e ? e.nombre : 'Ejercicio eliminado'; }
  function grupoEj(id) { const e = EJ.get(id); return e ? e.grupo : 'cuerpo'; }
  function planTexto(pl) {
    if (!pl) return '';
    const reps = pl.repsHasta ? pl.reps + '–' + pl.repsHasta : String(pl.reps);
    let t = pl.series + ' × ' + reps;
    if (pl.kg !== null && pl.kg !== undefined) {
      const kg = pl.kgHasta !== null && pl.kgHasta !== undefined && pl.kgHasta !== pl.kg ? pl.kg + '–' + pl.kgHasta : String(pl.kg);
      t += ' · ' + kg + ' kg';
    }
    return t;
  }
  function rutinaNombreCorto(id) { const r = R.buscar(data, id); return r ? r.nombre : ''; }
  function mmss(seg) {
    seg = Math.max(0, seg);
    return Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0');
  }
  function fmt(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return [h, m, x].map(n => String(n).padStart(2, '0')).join(':');
  }
  function cardioEnCurso() { return data.cardioActivo ? '<span class="chip on" data-action="cardio">Terminar cardio · <span class="mono" data-crono="cardio">' + fmt(Date.now() - data.cardioActivo.inicio) + '</span></span>' : '<button class="chip" data-action="cardio">Empezar cardio</button>'; }

  const FRASES = [
    'Cada serie cuenta. Hoy también.',
    'No hace falta ser perfecto, solo constante.',
    'Tu yo de dentro de un mes te lo va a agradecer.',
    'Pesa lo que puedas con buena forma y sigue.',
    'El progreso se nota cuando dejas de contarlo.',
    'Un día bueno a la vez.',
    'Lo que repites, te transforma.',
    'Hoy es buen día para ser fuerte.'
  ];
  function saludo() {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }
  function vistaHoy() {
    const r = R.rutinaDelDia(data, HOY);
    const dia = G.diaSemana(HOY);
    const est = RS.estadoHoy(data, HOY);
    const nombre = (data.perfil && data.perfil.nombre) || '';
    const frase = FRASES[(Number(HOY.slice(5, 7)) * 31 + Number(HOY.slice(8))) % FRASES.length];
    const cabecera = '<div class="hola"><p class="kicker">' + esc(fechaLarga(HOY)) + '</p>' +
      '<h1>' + esc(saludo()) + (nombre ? ', <span class="tur">' + esc(nombre) + '</span>' : '') + '</h1>' +
      '<p class="frase">' + esc(frase) + '</p></div>';
    const pedirNombre = nombre ? '' : '<div class="sec card nombre-card"><p class="gru">¿Cómo te llamamos?</p>' +
      '<div class="fila-nombre"><input id="perfil-nombre" class="buscar" type="text" maxlength="30" placeholder="Tu nombre" aria-label="Tu nombre"><button class="chip on" data-action="guardar-nombre">Guardar</button></div></div>';
    const tiles = '<div class="metricas sec">' +
      '<div class="metrica"><div class="gru">Racha</div><div class="disp num">' + est.racha + '</div><div class="cam sube">' + (est.racha === 1 ? 'día' : 'días seguidos') + '</div></div>' +
      '<div class="metrica"><div class="gru">Esta semana</div><div class="disp num">' + est.diasEstaSemana + '</div><div class="cam">' + (est.diasEstaSemana === 1 ? 'entreno' : 'entrenos') + '</div></div>' +
      '</div>';
    const ultimo = est.diasDesdeUltimo === null ? 'Aún no has registrado entrenos.' :
      est.diasDesdeUltimo === 0 ? 'Ya entrenaste hoy. Buen trabajo.' :
      'Tu último entreno fue hace ' + est.diasDesdeUltimo + (est.diasDesdeUltimo === 1 ? ' día.' : ' días.');
    let hoyCard;
    if (dia === 'domingo') hoyCard = '<div class="sec card hoy-card"><h2>Día de descanso</h2><p class="sub">Domingo sin entreno. Recupera y come bien.</p></div>';
    else if (r) hoyCard = '<div class="sec card hoy-card"><p class="gru">Hoy te toca</p><h2 class="grande">' + esc(r.nombre) + '</h2>' +
      '<p class="sub">' + r.ejercicios.length + ' ejercicios · ' + r.ejercicios.reduce((t, e) => t + e.series, 0) + ' series planeadas</p>' +
      '<div class="previa">' + r.ejercicios.slice(0, 4).map(e => figura(grupoEj(e.ejercicioId))).join('') + '</div>' +
      '<button class="btn" data-action="iniciar" style="margin-top:12px">Iniciar entrenamiento</button></div>';
    else hoyCard = '<div class="sec card hoy-card"><h2>Hoy no tienes rutina</h2><p class="sub">Asígnale una rutina a este día desde Rutinas.</p></div>';
    const semana = '<div class="semana">' + G.DIAS.map(d => {
      const id = data.asignaciones[d];
      return '<div class="dia' + (d === dia ? ' hoy' : '') + '"><b>' + DIA_CORTO[d] + '</b>' + (id ? '<small>' + esc(rutinaNombreCorto(id)) + '</small>' : '<small>—</small>') + '</div>';
    }).join('') + '</div>';
    return cabecera + pedirNombre + tiles + '<p class="sub" style="margin-top:8px">' + esc(ultimo) + '</p>' +
      '<div class="sec">' + hoyCard + '</div>' +
      '<div class="sec"><div class="barra">' + cardioEnCurso() + '</div></div>' +
      '<div class="sec"><h2>Semana</h2>' + semana + '</div>';
  }

  function vistaEntreno() {
    const s = data.sesionActiva;
    const bloques = s.ejercicios.length ? s.ejercicios.map((e, i) => {
      const marca = S.ultimaMarca(data, e.ejercicioId, s.fecha);
      const hint = '<div class="gru">Plan ' + esc(planTexto(e.plan)) + ' · descanso ' + (e.plan && e.plan.descanso ? e.plan.descanso : 90) + ' s</div>' + (marca ? '<div class="gru">Última vez ' + marca.kg + ' kg × ' + marca.reps + ' · ' + esc(fechaLarga(marca.fecha)) + '</div>' : '<div class="gru">Sin marca previa</div>');
      const series = e.series.map((x, j) =>
        '<div class="serie"><button class="chip' + (x.ds ? ' sel' : '') + '" data-action="alternar-drop" data-i="' + i + '" data-j="' + j + '" aria-pressed="' + (x.ds ? 'true' : 'false') + '">' + (x.ds ? 'Drop' : 'Serie ' + (j + 1)) + '</button>' +
        '<input type="number" inputmode="decimal" step="0.5" min="0" placeholder="kg" value="' + (x.kg ?? '') + '" aria-label="Kilos serie ' + (j + 1) + '" data-cambio="serie" data-i="' + i + '" data-j="' + j + '" data-campo="kg">' +
        '<input type="number" inputmode="numeric" min="0" placeholder="reps" value="' + (x.reps ?? '') + '" aria-label="Repeticiones serie ' + (j + 1) + '" data-cambio="serie" data-i="' + i + '" data-j="' + j + '" data-campo="reps">' +
        '<button class="chip" data-action="quitar-serie" data-i="' + i + '" data-j="' + j + '" aria-label="Quitar serie">×</button></div>'
      ).join('');
      return '<div class="card bloque"><div class="fila" style="border:0;padding:0">' + figura(grupoEj(e.ejercicioId)) +
        '<div class="info"><div class="nom">' + esc(nombreEj(e.ejercicioId)) + '</div>' + hint + '</div>' +
        '<div style="display:flex;gap:6px"><button class="chip" data-action="cambiar-ej" data-i="' + i + '">Cambiar</button><button class="chip" data-action="quitar-ejercicio" data-i="' + i + '" aria-label="Quitar ejercicio">×</button></div></div>' +
        series + '<div style="display:flex;gap:6px;margin-top:8px"><button class="chip" data-action="agregar-serie" data-i="' + i + '">+ Serie</button><button class="chip" data-action="agregar-drop" data-i="' + i + '">+ Drop set</button></div></div>';
    }).join('') : '<p class="vacio">Agrega un ejercicio para empezar.</p>';
    const cambiando = ui.cambiarIdx !== null && s.ejercicios[ui.cambiarIdx] ? '<p class="sub">Cambiar ' + esc(nombreEj(s.ejercicios[ui.cambiarIdx].ejercicioId)) + ' por otro ejercicio</p>' : '';
    const busq = ui.buscando ? '<div class="sec">' + cambiando + '<input class="buscar" type="search" placeholder="Buscar ejercicio" value="' + esc(ui.query) + '" data-input="busqueda" aria-label="Buscar ejercicio"><div id="chips"></div><div class="lista-busqueda" id="resultados"></div></div>'
      : '<div class="sec"><button class="btn sec2" data-action="abrir-busqueda-sesion">Agregar ejercicio</button></div>';
    const descanso = data.descansoActivo && !data.descansoActivo.avisado ? '<div class="descanso" role="timer" aria-live="off"><div><span class="gru">Descanso</span><div class="mono num descanso-num' + (S.descansoRestante(data) <= 5 ? ' urge' : '') + '" data-descanso>' + mmss(S.descansoRestante(data)) + '</div></div>' +
      '<div class="descanso-btns"><button class="chip" data-action="desc-ajustar" data-delta="-15">−15 s</button><button class="chip" data-action="desc-ajustar" data-delta="15">+15 s</button><button class="chip" data-action="desc-saltar">Saltar</button></div></div>' : '';
    return '<p class="kicker">Entrenamiento de hoy</p><div class="crono mono" data-crono="entreno">' + fmt(Date.now() - s.inicio) + '</div>' + descanso +
      '<div class="barra">' + cardioEnCurso() + '</div>' +
      '<div class="sec">' + bloques + '</div>' + busq +
      '<div class="sec"><button class="btn" data-action="terminar-entreno">Terminar entrenamiento</button></div>';
  }

  function txtCambio(c) {
    if (!c) return '';
    if (c.tipo === 'nuevo') return 'nuevo';
    if (c.tipo === 'sin-datos') return '—';
    if (c.pct > 0) return '+' + c.pct + '%';
    if (c.pct < 0) return '−' + Math.abs(c.pct) + '%';
    return '0%';
  }
  function claseCambio(c) { return c && c.tipo === 'cambio' && c.pct < 0 ? 'bajo' : 'sube'; }
  function tarjeta(label, valor, cambio) {
    return '<div class="metrica"><div class="gru">' + label + '</div><div class="disp num">' + valor + '</div>' +
      '<div class="cam ' + claseCambio(cambio) + '">' + txtCambio(cambio) + '</div></div>';
  }
  function etiquetaPeriodo(cmp) {
    const a = cmp.actual;
    if (ui.periodo === 'semana') return 'Semana del ' + G.desdeISO(a.desde).getDate() + ' al ' + G.desdeISO(a.hasta).getDate() + ' de ' + MESES[G.desdeISO(a.hasta).getMonth()];
    if (ui.periodo === 'mes') return MESES[G.desdeISO(a.desde).getMonth()][0].toUpperCase() + MESES[G.desdeISO(a.desde).getMonth()].slice(1) + ' ' + a.desde.slice(0, 4);
    return a.desde.slice(0, 4);
  }
  function vistaResumen() {
    const hoy = HOY;
    let cmp, vs;
    if (ui.periodo === 'semana') {
      const lunes = G.sumarDias(G.lunesDe(hoy), -7 * ui.desplaza);
      cmp = RS.semanaConFoto(data, lunes, hoy); vs = 'vs semana pasada';
    } else if (ui.periodo === 'mes') {
      const d = G.desdeISO(hoy); d.setMonth(d.getMonth() - ui.desplaza);
      cmp = RS.mesComparado(data, d.getFullYear(), d.getMonth()); vs = 'vs mes pasado';
    } else {
      cmp = RS.anioComparado(data, G.desdeISO(hoy).getFullYear() - ui.desplaza); vs = 'vs año pasado';
    }
    const a = cmp.actual, c = cmp.cambios;
    const tabs = [['semana','Semana'],['mes','Mes'],['anio','Año']].map(([k, t]) =>
      '<button class="chip' + (ui.periodo === k ? ' on' : '') + '" data-action="periodo" data-p="' + k + '">' + t + '</button>').join('');
    const nav = '<div class="navp"><button class="chip" data-action="atras" aria-label="Periodo anterior">←</button>' +
      '<span class="gru">' + esc(etiquetaPeriodo(cmp)) + (ui.desplaza === 0 ? ' · actual' : '') + '</span>' +
      '<button class="chip" data-action="adelante" aria-label="Periodo siguiente" ' + (ui.desplaza === 0 ? 'disabled' : '') + '>→</button></div>';
    const metricas = '<div class="metricas">' +
      tarjeta('Volumen (kg)', a.volumen.toLocaleString('es-MX'), c.volumen) +
      tarjeta('Entreno (min)', a.minutosEntreno, c.minutosEntreno) +
      tarjeta('Cardio (min)', a.minutosCardio, c.minutosCardio) +
      tarjeta('Días', a.dias, c.dias) +
      '</div><p class="sub" style="margin-top:8px">Comparado ' + vs + '. Series ' + a.series + (a.dropsets ? ' (' + a.dropsets + ' drop)' : '') + ' · reps ' + a.reps + '.</p>';
    const prs = a.prs.length ? '<div class="card">' + a.prs.map(p => {
      const e = C.EJERCICIOS.find(x => x.id === p.ejercicioId);
      return '<div class="fila"><div class="info"><div class="nom">' + esc(e ? e.nombre : 'Ejercicio') + '</div><div class="gru">' + esc(G.desdeISO(p.fecha).getDate()) + ' de ' + MESES[G.desdeISO(p.fecha).getMonth()] + '</div></div><span class="plan">' + p.kg + ' kg × ' + p.reps + '</span></div>';
    }).join('') + '</div>' : '<p class="vacio">Sin récords en este periodo.</p>';
    const gruposOrd = Object.entries(a.grupos).sort((x, y) => y[1] - x[1]);
    const max = gruposOrd.length ? gruposOrd[0][1] : 1;
    const barras = gruposOrd.length ? gruposOrd.map(([g, n]) =>
      '<div class="barra-g"><span class="gru">' + esc(C.GRUPOS[g] || g) + '</span><div class="pista"><div class="relleno" style="width:' + Math.round(n / max * 100) + '%"></div></div><span class="plan">' + n + '</span></div>').join('')
      : '<p class="vacio">Sin series en este periodo.</p>';
    return '<h1>Resumen</h1><div class="tabs" style="margin-top:14px">' + tabs + '</div>' + nav + '<div class="sec">' + metricas + '</div>' +
      '<div class="sec"><h2>Récords</h2><div class="sec">' + prs + '</div></div>' +
      '<div class="sec"><h2>Series por grupo</h2><div class="sec card">' + barras + '</div></div>';
  }

  function vistaRegistro() {
    const base = ui.mesRegistro || HOY.slice(0, 7);
    const anio = Number(base.slice(0, 4)), mes0 = Number(base.slice(5, 7)) - 1;
    const cal = RS.diasDelMes(data, anio, mes0);
    const cab = ['L','M','X','J','V','S','D'].map(l => '<div class="cab">' + l + '</div>').join('');
    const huecos = '<div></div>'.repeat(cal.huecos);
    const celdas = cal.dias.map(d => {
      const n = d.sesiones.length, c = d.cardio.length;
      const marcas = (n ? '<i class="pt fz"></i>' : '') + (c ? '<i class="pt az"></i>' : '');
      const sel = ui.diaSel === d.fecha ? ' sel' : '';
      const hoy = d.fecha === HOY ? ' hoy' : '';
      return '<button class="celda' + sel + hoy + '" data-action="dia" data-f="' + d.fecha + '" aria-label="' + Number(d.fecha.slice(8)) + ' de ' + MESES[mes0] + (n ? ', ' + n + ' entrenos' : '') + '"><span>' + Number(d.fecha.slice(8)) + '</span><span class="marcas">' + marcas + '</span></button>';
    }).join('');
    let detalle = '<p class="vacio">Toca un día para ver lo que hiciste.</p>';
    if (ui.diaSel) {
      const d = cal.dias.find(x => x.fecha === ui.diaSel);
      if (d && (d.sesiones.length || d.cardio.length)) {
        detalle = d.sesiones.map(s => {
          const rut = s.rutinaId ? rutinaNombreCorto(s.rutinaId) : 'Entrenamiento libre';
          const series = s.ejercicios.reduce((t, e) => t + e.series.length, 0);
          return '<div class="fila"><div class="info"><div class="nom">' + esc(rut || 'Entrenamiento') + '</div><div class="gru">' +
            s.duracionMin + ' min · ' + s.ejercicios.length + ' ejercicios · ' + series + ' series · ' + G.volumenSesion(s).toLocaleString('es-MX') + ' kg</div></div></div>';
        }).join('') + d.cardio.map(c => '<div class="fila"><div class="info"><div class="nom">Cardio</div><div class="gru">' + c.minutos + ' min</div></div></div>').join('');
      } else detalle = '<p class="vacio">Sin registros este día.</p>';
    }
    return '<h1>Registro</h1><div class="navp"><button class="chip" data-action="mes" data-d="-1" aria-label="Mes anterior">←</button>' +
      '<span class="gru">' + esc(MESES[mes0]) + ' ' + anio + '</span><button class="chip" data-action="mes" data-d="1" aria-label="Mes siguiente">→</button></div>' +
      '<div class="cuadricula">' + cab + huecos + celdas + '</div>' +
      '<div class="sec card">' + detalle + '</div>';
  }

  function vistaDatos() {
    return '<div class="sec"><h2>Tu perfil</h2><div class="sec card"><label class="gru" for="perfil-edit">Nombre</label><input id="perfil-edit" class="buscar" type="text" maxlength="30" value="' + esc((data.perfil && data.perfil.nombre) || '') + '" data-cambio="perfil"></div></div>' +
      '<div class="sec"><h2>Respaldo</h2><p class="sub">Tus datos viven en este navegador. Exporta un respaldo de vez en cuando y guárdalo.</p>' +
      '<div class="sec card dias" style="display:flex;flex-direction:column;gap:8px">' +
      '<button class="btn" data-action="exportar">Exportar respaldo (JSON)</button>' +
      '<button class="btn sec2" data-action="importar">Importar respaldo</button>' +
      '<input type="file" id="archivo-respaldo" accept="application/json,.json" hidden></div></div>';
  }

  function vistaRutinas() {
    if (ui.editando) { const r = R.buscar(data, ui.editando); if (r) return vistaEditor(r); ui.editando = null; }
    const lista = data.rutinas.length ? data.rutinas.map(r =>
      '<div class="fila"><div class="info"><div class="nom">' + esc(r.nombre) + '</div><div class="gru">' + r.ejercicios.length + ' ejercicios</div></div>' +
      '<button class="chip" data-action="editar" data-id="' + r.id + '">Editar</button></div>').join('') : '<p class="vacio">Todavía no tienes rutinas.</p>';
    const opciones = (sel) => '<option value="">Descanso</option>' + data.rutinas.map(r =>
      '<option value="' + r.id + '"' + (r.id === sel ? ' selected' : '') + '>' + esc(r.nombre) + '</option>').join('');
    const asign = G.DIAS.filter(d => d !== 'domingo').map(d =>
      '<div class="d">' + DIA_ETIQ[d] + '</div><select data-cambio="asignar" data-dia="' + d + '">' + opciones(data.asignaciones[d]) + '</select>').join('');
    return '<h1>Rutinas</h1><div style="margin-top:14px"><button class="btn" data-action="nueva">Nueva rutina</button></div>' +
      '<div class="sec card">' + lista + '</div>' +
      '<div class="sec"><h2>Asignación semanal</h2><p class="sub">Domingo es descanso.</p><div class="sec card dias">' + asign + '</div></div>';
  }

  function vistaEditor(r) {
    const campo = (i, nombre, valor, label, extra) => '<input type="number" inputmode="' + (nombre.startsWith('kg') ? 'decimal' : 'numeric') + '" ' + (extra || '') +
      ' value="' + (valor === null || valor === undefined ? '' : valor) + '" aria-label="' + label + '" placeholder="' + (nombre.endsWith('Hasta') ? 'hasta' : '') + '" data-cambio="plan" data-i="' + i + '" data-campo="' + nombre + '">';
    const filas = r.ejercicios.length ? r.ejercicios.map((e, i) =>
      '<div class="bloque-plan">' +
      '<div class="fila" style="border:0;padding:0">' + figura(grupoEj(e.ejercicioId)) +
      '<div class="info"><div class="nom wrap">' + esc(nombreEj(e.ejercicioId)) + '</div><div class="gru">' + esc(C.GRUPOS[grupoEj(e.ejercicioId)] || '') + '</div></div>' +
      '<button class="chip" data-action="quitar" data-i="' + i + '" aria-label="Quitar">×</button></div>' +
      '<div class="plan-campos">' +
      '<label class="cmp"><span class="gru">Series</span>' + campo(i, 'series', e.series, 'Series', 'min="1" max="20"') + '</label>' +
      '<label class="cmp"><span class="gru">Reps</span><span class="par">' + campo(i, 'reps', e.reps, 'Repeticiones', 'min="1" max="100"') + '<span>–</span>' + campo(i, 'repsHasta', e.repsHasta, 'Repeticiones hasta', 'min="1" max="100"') + '</span></label>' +
      '<label class="cmp"><span class="gru">Kg</span><span class="par">' + campo(i, 'kg', e.kg, 'Kilos', 'min="0" step="0.5"') + '<span>–</span>' + campo(i, 'kgHasta', e.kgHasta, 'Kilos hasta', 'min="0" step="0.5"') + '</span></label>' +
      '<label class="cmp"><span class="gru">Descanso</span><select data-cambio="plan" data-i="' + i + '" data-campo="descanso" aria-label="Descanso entre series">' + R.DESCANSOS.map(d => '<option value="' + d + '"' + (Number(e.descanso) === d ? ' selected' : '') + '>' + (d < 60 ? d + ' s' : (d / 60) + ' min') + '</option>').join('') + '</select></label>' +
      '</div></div>').join('') : '<p class="vacio">Agrega ejercicios a esta rutina.</p>';
    const busq = ui.buscando && ui.modo === 'rutina' ? '<div class="sec"><input class="buscar" type="search" placeholder="Buscar ejercicio, por ejemplo: spider, face pull" value="' + esc(ui.query) + '" data-input="busqueda" aria-label="Buscar ejercicio"><div id="chips"></div><div class="lista-busqueda" id="resultados"></div></div>'
      : '<div class="sec"><button class="btn sec2" data-action="abrir-busqueda">Agregar ejercicio</button></div>';
    return '<div style="display:flex;justify-content:space-between;align-items:center"><button class="chip" data-action="volver">← Rutinas</button>' +
      '<button class="chip" data-action="eliminar-rutina" data-id="' + r.id + '">Eliminar rutina</button></div>' +
      '<div style="margin-top:14px"><input class="nombre" value="' + esc(r.nombre) + '" aria-label="Nombre de la rutina" data-cambio="nombre"></div>' +
      '<div class="sec card">' + filas + '</div>' + busq;
  }

  function formularioEjercicio() {
    const grupos = Object.keys(C.GRUPOS).map(g => '<option value="' + g + '">' + esc(C.GRUPOS[g]) + '</option>').join('');
    const equipos = EQUIPOS.map(q => '<option value="' + esc(q) + '">' + esc(q) + '</option>').join('');
    return '<div class="card form-ej"><label class="gru" for="ej-nombre">Nombre</label>' +
      '<input id="ej-nombre" class="buscar" type="text" maxlength="80" placeholder="Por ejemplo: curl a una mano en banco">' +
      '<label class="gru" for="ej-grupo">Grupo muscular</label><select id="ej-grupo">' + grupos + '</select>' +
      '<label class="gru" for="ej-equipo">Equipo</label><select id="ej-equipo">' + equipos + '</select>' +
      '<div class="acciones"><button class="btn peq" data-action="guardar-ejercicio">Guardar y agregar</button>' +
      '<button class="chip" data-action="cancelar-ejercicio">Cancelar</button></div></div>';
  }
  function pintarResultados() {
    const cont = $('#resultados'); if (!cont) return;
    const chipsBox = $('#chips');
    if (ui.creando) { if (chipsBox) chipsBox.innerHTML = ''; cont.innerHTML = formularioEjercicio(); return; }
    const botonCrear = '<div style="margin-top:10px"><button class="btn sec2" data-action="crear-ejercicio">+ Crear ejercicio a mano</button></div>';
    const todos = C.EJERCICIOS.concat(data.ejercicios || []);
    const q = ui.query.trim().toLowerCase();
    const hayTexto = q.length >= 2;
    const hayGrupo = !!ui.grupo;
    const chips = '<div class="grupos' + (hayGrupo ? ' compacto' : '') + '" role="group" aria-label="Grupos musculares">' + Object.keys(C.GRUPOS).filter(g => g !== 'cuerpo').map(g =>
      '<button class="gchip' + (ui.grupo === g ? ' on' : '') + '" data-action="grupo" data-g="' + g + '" aria-pressed="' + (ui.grupo === g) + '">' +
      '<span class="gico">' + I.icono(g) + '</span>' + esc(C.GRUPOS[g]) + '</button>').join('') + '</div>';
    let equipos = '';
    if (hayGrupo) {
      const del = todos.filter(e => e.grupo === ui.grupo);
      const tipos = [...new Set(del.map(e => e.equipo || 'otro'))].sort();
      equipos = '<div class="equipos">' + '<button class="chip' + (!ui.equipoF ? ' on' : '') + '" data-action="equipo" data-e="">Todos</button>' +
        tipos.map(t => '<button class="chip' + (ui.equipoF === t ? ' on' : '') + '" data-action="equipo" data-e="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>';
    }
    if (chipsBox) chipsBox.innerHTML = chips + equipos;
    if (!hayTexto && !hayGrupo) {
      cont.innerHTML = '<p class="vacio">Elige un grupo o escribe al menos 2 letras.</p>' + botonCrear;
      return;
    }
    const palabras = q.split(/\s+/).filter(p => p && !['de','con','el','la','en','a'].includes(p));
    const texto = (e) => {
      let t = (e.nombre + ' ' + (e.original || '')).toLowerCase();
      if (/bench|press/.test(t)) t += ' banca press';
      if (/banca/.test(t)) t += ' bench';
      return t;
    };
    const coincide = (e) => { const t = texto(e); return palabras.length ? palabras.every(p => t.includes(p)) : t.includes(q); };
    const puntaje = (e) => { const n = e.nombre.toLowerCase(); return n.startsWith(q) ? 0 : (n.includes(' ' + q) ? 1 : 2); };
    let res = todos.filter(e => (!hayGrupo || e.grupo === ui.grupo) && (!ui.equipoF || (e.equipo || 'otro') === ui.equipoF) && (!hayTexto || coincide(e)));
    res = hayTexto ? res.sort((x, y) => puntaje(x) - puntaje(y) || x.nombre.localeCompare(y.nombre)) : res.sort((x, y) => x.nombre.localeCompare(y.nombre));
    const total = res.length;
    res = res.slice(0, 60);
    cont.innerHTML = (total ? '<p class="gru" style="margin:4px 0 6px">' + total + (total === 1 ? ' ejercicio' : ' ejercicios') + (total > 60 ? ' (mostrando 60, afina la búsqueda)' : '') + '</p>' : '') +
      (res.length ? '<div class="card">' + res.map(e =>
        '<div class="fila" role="button" tabindex="0" data-action="agregar" data-ej="' + e.id + '" style="cursor:pointer">' + figura(e.grupo) +
        '<div class="info"><div class="nom wrap">' + esc(e.nombre) + '</div><div class="gru">' + esc(C.GRUPOS[e.grupo] || '') + ' · ' + esc(e.equipo || '') + (e.nicho ? ' · nicho' : '') + '</div></div>' +
        '<span class="chip">+ Agregar</span></div>').join('') + '</div>' : (hayTexto || hayGrupo ? '<p class="vacio">Sin resultados.</p>' : '')) + botonCrear;
  }

  function render() {
    const enEntreno = !!data.sesionActiva;
    $('#nav').hidden = enEntreno;
    let html;
    if (enEntreno) html = vistaEntreno();
    else if (ui.vista === 'resumen') html = vistaResumen();
    else if (ui.vista === 'registro') html = vistaRegistro() + vistaDatos();
    else html = ui.vista === 'hoy' ? vistaHoy() : (ui.vista === 'rutinas' ? vistaRutinas() : vistaHoy());
    $('#app').innerHTML = html;
    document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.vista === ui.vista ? 'page' : 'false'));
    if (ui.buscando) pintarResultados();
  }
  function irA(v) { ui.vista = v; ui.editando = null; ui.buscando = false; ui.creando = false; ui.query = ''; ui.cambiarIdx = null; render(); }

  function tick() {
    const ahora = Date.now();
    if (data.sesionActiva) {
      document.querySelectorAll('[data-crono="entreno"]').forEach(el => el.textContent = fmt(ahora - data.sesionActiva.inicio));
      if (ahora - (data.sesionActiva.ultimoLatido || 0) >= 5000) { S.latido(data, ahora); guardar(); }
    }
    if (data.cardioActivo) document.querySelectorAll('[data-crono="cardio"]').forEach(el => el.textContent = fmt(ahora - data.cardioActivo.inicio));
    if (data.descansoActivo) {
      if (S.descansoTermino(data, ahora)) {
        if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
        toast('Descanso terminado');
        guardar(); render(); return;
      }
      const quedan = S.descansoRestante(data, ahora);
      document.querySelectorAll('[data-descanso]').forEach(el => { el.textContent = mmss(quedan); el.classList.toggle('urge', quedan <= 5); });
    }
  }
  function latidoYGuardar() { if (data.sesionActiva) S.latido(data, Date.now()); guardar(); }

  // En sesión: agrega el ejercicio, o lo usa para reemplazar uno si el usuario tocó "Cambiar"
  function elegirEnSesion(id) {
    if (ui.cambiarIdx !== null) {
      const r = S.cambiarEjercicio(data, ui.cambiarIdx, id);
      toast(r === 'reemplazado' ? 'Ejercicio cambiado' : 'Ejercicio agregado después');
      ui.cambiarIdx = null;
    } else { S.agregarEjercicio(data, id); toast('Ejercicio agregado'); }
  }
  function accion(a, d) {
    try {
      if (a === 'dia') { ui.diaSel = ui.diaSel === d.f ? null : d.f; return render(); }
      if (a === 'mes') {
        const base = ui.mesRegistro || HOY.slice(0, 7);
        const dt = new Date(Number(base.slice(0, 4)), Number(base.slice(5, 7)) - 1 + Number(d.d), 1);
        ui.mesRegistro = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); ui.diaSel = null; return render();
      }
      if (a === 'exportar') {
        const blob = new Blob([G.exportar(data)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url; enlace.download = 'respaldo-gym-' + HOY + '.json';
        document.body.appendChild(enlace); enlace.click(); enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return toast('Respaldo descargado');
      }
      if (a === 'importar') { const el = document.getElementById('archivo-respaldo'); if (el) el.click(); return; }
      if (a === 'guardar-nombre') {
        const v = ($('#perfil-nombre') || {}).value || '';
        if (!v.trim()) throw new Error('Escribe tu nombre');
        data.perfil = { nombre: v.trim().slice(0, 30) }; guardar(); toast('¡Hola, ' + data.perfil.nombre + '!'); return render();
      }
      if (a === 'grupo') {
        ui.grupo = ui.grupo === d.g ? null : d.g; ui.equipoF = null; pintarResultados();
        if (ui.grupo) { const lista = $('#resultados'); if (lista) lista.scrollIntoView({ block: 'start' }); }
        return;
      }
      if (a === 'equipo') { ui.equipoF = d.e && ui.equipoF !== d.e ? d.e : null; return pintarResultados(); }
      if (a === 'crear-ejercicio') { ui.creando = true; return pintarResultados(); }
      if (a === 'cancelar-ejercicio') { ui.creando = false; return pintarResultados(); }
      if (a === 'guardar-ejercicio') {
        const ej = G.crearEjercicio(data, { nombre: $('#ej-nombre').value, grupo: $('#ej-grupo').value, equipo: $('#ej-equipo').value });
        EJ.set(ej.id, ej);
        if (data.sesionActiva && ui.modo === 'sesion') elegirEnSesion(ej.id);
        else R.agregarEjercicio(data, ui.editando, ej.id);
        guardar(); ui.buscando = false; ui.creando = false; ui.query = '';
        toast('Ejercicio creado y agregado'); return render();
      }
      if (a === 'periodo') { ui.periodo = d.p; ui.desplaza = 0; return render(); }
      if (a === 'atras') { ui.desplaza++; return render(); }
      if (a === 'adelante') { ui.desplaza = Math.max(0, ui.desplaza - 1); return render(); }
      if (a === 'iniciar') {
        const r = R.rutinaDelDia(data, HOY);
        S.iniciar(data, r ? r.id : null, HOY, Date.now()); guardar(); toast('Entrenamiento en curso'); return render();
      }
      if (a === 'terminar-entreno') {
        if (!confirm('¿Terminar el entrenamiento?')) return;
        const s = S.terminar(data, Date.now()); guardar(); toast('Guardado · ' + s.duracionMin + ' min'); ui.buscando = false; return render();
      }
      if (a === 'cardio') {
        if (data.cardioActivo) { const c = S.terminarCardio(data, Date.now(), 'cardio'); guardar(); toast('Cardio guardado · ' + c.minutos + ' min'); }
        else { S.iniciarCardio(data, Date.now()); guardar(); toast('Cardio en curso'); }
        return render();
      }
      if (a === 'agregar-serie') { S.agregarSerie(data, Number(d.i)); guardar(); return render(); }
      if (a === 'agregar-drop') { S.agregarSerie(data, Number(d.i), true); guardar(); return render(); }
      if (a === 'alternar-drop') { S.alternarDrop(data, Number(d.i), Number(d.j)); guardar(); return render(); }
      if (a === 'quitar-serie') { S.quitarSerie(data, Number(d.i), Number(d.j)); guardar(); return render(); }
      if (a === 'quitar-ejercicio') { S.quitarEjercicio(data, Number(d.i)); guardar(); return render(); }
      if (a === 'desc-ajustar') { S.ajustarDescanso(data, Number(d.delta), Date.now()); guardar(); return render(); }
      if (a === 'desc-saltar') { S.saltarDescanso(data); guardar(); return render(); }
      if (a === 'abrir-busqueda-sesion') { ui.buscando = true; ui.creando = false; ui.grupo = null; ui.equipoF = null; ui.modo = 'sesion'; ui.query = ''; ui.cambiarIdx = null; return render(); }
      if (a === 'cambiar-ej') { ui.buscando = true; ui.creando = false; ui.grupo = null; ui.equipoF = null; ui.modo = 'sesion'; ui.query = ''; ui.cambiarIdx = Number(d.i); return render(); }
      if (a === 'nueva') { const r = R.crear(data, 'Nueva rutina'); guardar(); ui.editando = r.id; ui.buscando = false; return render(); }
      if (a === 'editar') { ui.editando = d.id; ui.buscando = false; ui.query = ''; return render(); }
      if (a === 'volver') { ui.editando = null; ui.buscando = false; return render(); }
      if (a === 'abrir-busqueda') { ui.buscando = true; ui.creando = false; ui.grupo = null; ui.equipoF = null; ui.modo = 'rutina'; ui.query = ''; return render(); }
      if (a === 'agregar') {
        if (data.sesionActiva && ui.modo === 'sesion') elegirEnSesion(d.ej);
        else { R.agregarEjercicio(data, ui.editando, d.ej); toast('Ejercicio agregado'); }
        guardar(); ui.buscando = false; ui.query = ''; return render();
      }
      if (a === 'quitar') { R.quitarEjercicio(data, ui.editando, Number(d.i)); guardar(); return render(); }
      if (a === 'eliminar-rutina') {
        if (!confirm('¿Eliminar esta rutina? También se quitará de los días asignados.')) return;
        R.eliminar(data, d.id); guardar(); ui.editando = null; toast('Rutina eliminada'); return render();
      }
    } catch (e) { toast(e.message); }
  }

  document.addEventListener('click', (e) => {
    const nav = e.target.closest('#nav [data-vista]');
    if (nav) return irA(nav.dataset.vista);
    const t = e.target.closest('[data-action]');
    if (t) accion(t.dataset.action, t.dataset);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-action="agregar"]')) { e.preventDefault(); accion('agregar', e.target.dataset); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    try {
      if (t.dataset.cambio === 'asignar') { R.asignar(data, t.dataset.dia, t.value || null); guardar(); toast('Asignación guardada'); return render(); }
      if (t.dataset.cambio === 'plan') {
        const cambio = {}; cambio[t.dataset.campo] = t.value;
        R.actualizarPlan(data, ui.editando, Number(t.dataset.i), cambio);
        guardar(); return render();
      }
      if (t.dataset.cambio === 'perfil') { data.perfil = { nombre: t.value.trim().slice(0, 30) }; guardar(); return render(); }
      if (t.dataset.cambio === 'nombre') { R.renombrar(data, ui.editando, t.value); guardar(); return render(); }
      if (t.dataset.cambio === 'serie') {
        const antes = data.descansoActivo ? data.descansoActivo.inicio : null;
        S.actualizarSerie(data, Number(t.dataset.i), Number(t.dataset.j), t.dataset.campo, t.value, Date.now());
        guardar();
        if (data.descansoActivo && data.descansoActivo.inicio !== antes) render();
        return;
      }
    } catch (err) { toast(err.message); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'archivo-respaldo' || !e.target.files || !e.target.files[0]) return;
    const archivo = e.target.files[0];
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const nuevos = G.importar(String(lector.result));
        if (!confirm('Esto reemplaza los datos de este navegador por el respaldo. ¿Continuar?')) return;
        data = nuevos; guardar(); ui.editando = null; ui.buscando = false; toast('Respaldo importado'); render();
      } catch (err) { toast(err.message); }
    };
    lector.readAsText(archivo);
    e.target.value = '';
  });
  document.addEventListener('input', (e) => {
    if (e.target.dataset.input === 'busqueda') { ui.query = e.target.value; pintarResultados(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) latidoYGuardar(); });
  window.addEventListener('pagehide', latidoYGuardar);

  // Al abrir: si la app se cerró con un entrenamiento en curso, cuenta hasta el último latido
  if (data.sesionActiva) {
    const s = S.recuperar(data); guardar();
    if (s) toast('Entrenamiento cerrado al salir: ' + s.duracionMin + ' min');
  }
  if (RS.cerrarSemanas(data, HOY, 12)) guardar();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  render();
  setInterval(tick, 1000);
})();
