(function (raiz) {
  'use strict';
  function GD() { return (typeof module !== 'undefined' && module.exports) ? require('./datos.js') : raiz.GymDatos; }
  function GR() { return (typeof module !== 'undefined' && module.exports) ? require('./rutinas.js') : raiz.GymRutinas; }
  const minutos = (ms) => Math.round(ms / 60000);
  function iniciar(data, rutinaId, fechaISO, ahora) {
    if (data.sesionActiva) throw new Error('Ya hay un entrenamiento en curso');
    const r = GR().buscar(data, rutinaId);
    const ejercicios = r ? r.ejercicios.map(e => ({ ejercicioId: e.ejercicioId, plan: { series: e.series, reps: e.reps, repsHasta: e.repsHasta, kg: e.kg, kgHasta: e.kgHasta, descanso: e.descanso === undefined ? 90 : e.descanso }, series: [] })) : [];
    data.sesionActiva = { fecha: fechaISO, rutinaId: rutinaId || null, inicio: ahora, ultimoLatido: ahora, ejercicios: ejercicios };
    return data.sesionActiva;
  }
  function latido(data, ahora) {
    if (data.sesionActiva) data.sesionActiva.ultimoLatido = ahora;
  }
  function exigirActiva(data) {
    if (!data.sesionActiva) throw new Error('No hay entrenamiento en curso');
    return data.sesionActiva;
  }
  function agregarEjercicio(data, ejercicioId) {
    exigirActiva(data).ejercicios.push({ ejercicioId: ejercicioId, series: [] });
  }
  function agregarSerie(data, i, drop) {
    const e = exigirActiva(data).ejercicios[i];
    if (!e) throw new Error('Ejercicio no existe');
    e.series.push(drop ? { kg: null, reps: null, ds: true } : { kg: null, reps: null });
  }
  function completa(s) { return s.kg !== null && s.reps !== null; }
  // Al completarse una serie (kg y reps), arranca el descanso de ese ejercicio
  function actualizarSerie(data, i, j, campo, valor, ahora) {
    const e = exigirActiva(data).ejercicios[i];
    const s = e && e.series[j];
    if (!s) throw new Error('Serie no existe');
    if (campo !== 'kg' && campo !== 'reps') throw new Error('Campo inválido');
    const antes = completa(s);
    if (valor === '' || valor === null || valor === undefined) { s[campo] = null; return; }
    const n = Number(valor);
    if (!isFinite(n) || n < 0) throw new Error('Valor inválido');
    s[campo] = campo === 'reps' ? Math.round(n) : n;
    if (!antes && completa(s) && !s.ds && e.plan && e.plan.descanso) {
      data.descansoActivo = { inicio: ahora || Date.now(), duracion: e.plan.descanso, avisado: false };
    }
  }
  // Segundos que faltan del descanso (puede ser negativo si ya terminó)
  function descansoRestante(data, ahora) {
    const d = data.descansoActivo;
    if (!d) return null;
    return Math.round(d.duracion - ((ahora || Date.now()) - d.inicio) / 1000);
  }
  function ajustarDescanso(data, delta, ahora) {
    const d = data.descansoActivo;
    if (!d) return null;
    d.duracion = Math.max(5, Math.min(600, d.duracion + delta));
    if (descansoRestante(data, ahora) > 0) d.avisado = false;
    return descansoRestante(data, ahora);
  }
  function saltarDescanso(data) { data.descansoActivo = null; }
  // Devuelve true una sola vez, cuando el descanso llega a cero
  function descansoTermino(data, ahora) {
    const d = data.descansoActivo;
    if (!d || d.avisado) return false;
    if (descansoRestante(data, ahora) > 0) return false;
    d.avisado = true;
    return true;
  }
  // Un drop set cuenta en volumen y reps, pero no para récords ni para la marca previa
  function alternarDrop(data, i, j) {
    const s = exigirActiva(data).ejercicios[i].series[j];
    if (!s) throw new Error('Serie no existe');
    s.ds = !s.ds;
    if (!s.ds) delete s.ds;
    return !!s.ds;
  }
  function quitarSerie(data, i, j) {
    exigirActiva(data).ejercicios[i].series.splice(j, 1);
  }
  // Cambia un ejercicio en plena sesión. Si ya tiene series registradas, el nuevo va después
  // para no mezclar datos de dos ejercicios distintos.
  function cambiarEjercicio(data, i, ejercicioId) {
    const ses = exigirActiva(data);
    const e = ses.ejercicios[i];
    if (!e) throw new Error('Ejercicio no existe');
    const usado = e.series.some(x => x.kg !== null || x.reps !== null);
    if (!usado) { e.ejercicioId = ejercicioId; return 'reemplazado'; }
    ses.ejercicios.splice(i + 1, 0, { ejercicioId: ejercicioId, plan: Object.assign({}, e.plan), series: [] });
    return 'agregado';
  }
  function quitarEjercicio(data, i) {
    exigirActiva(data).ejercicios.splice(i, 1);
  }
  function terminar(data, ahora) {
    const s = exigirActiva(data);
    const ejercicios = s.ejercicios
      .map(e => ({ ejercicioId: e.ejercicioId, series: e.series.filter(x => x.kg !== null || x.reps !== null) }))
      .filter(e => e.series.length);
    const sesion = { fecha: s.fecha, rutinaId: s.rutinaId, duracionMin: minutos(ahora - s.inicio), ejercicios: ejercicios };
    data.sesiones.push(sesion);
    data.sesionActiva = null;
    data.descansoActivo = null;
    return sesion;
  }
  // Si la app se cerró con un entrenamiento en curso, el tiempo cuenta hasta el último latido
  function recuperar(data) {
    const s = data.sesionActiva;
    // La sesión sigue en curso: el cronómetro se calcula desde la hora de inicio.
    return s || null;
  }
  function iniciarCardio(data, ahora) {
    if (data.cardioActivo) throw new Error('Ya hay cardio en curso');
    data.cardioActivo = { fecha: GD().fechaISO(new Date(ahora)), inicio: ahora };
    return data.cardioActivo;
  }
  function terminarCardio(data, ahora, tipo) {
    if (!data.cardioActivo) throw new Error('No hay cardio en curso');
    const c = { fecha: data.cardioActivo.fecha, minutos: minutos(ahora - data.cardioActivo.inicio), tipo: tipo || 'cardio' };
    data.cardio.push(c);
    data.cardioActivo = null;
    return c;
  }
  function ultimaMarca(data, ejercicioId, antesDe) {
    const hist = data.sesiones.filter(s => (!antesDe || s.fecha < antesDe));
    for (let k = hist.length - 1; k >= 0; k--) {
      const e = hist[k].ejercicios.find(x => x.ejercicioId === ejercicioId);
      const normales = e ? e.series.filter(x => !x.ds) : [];
      if (normales.length) {
        const mejor = normales.reduce((a, b) => ((b.kg || 0) > (a.kg || 0) ? b : a));
        return { kg: mejor.kg, reps: mejor.reps, fecha: hist[k].fecha };
      }
    }
    return null;
  }
  const API = { descansoRestante, ajustarDescanso, saltarDescanso, descansoTermino, iniciar, latido, agregarEjercicio, agregarSerie, alternarDrop, cambiarEjercicio, actualizarSerie, quitarSerie, quitarEjercicio, terminar, recuperar, iniciarCardio, terminarCardio, ultimaMarca };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.GymSesiones = API;
})(typeof window !== 'undefined' ? window : globalThis);
