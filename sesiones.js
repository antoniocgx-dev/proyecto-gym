(function (raiz) {
  'use strict';
  function GD() { return (typeof module !== 'undefined' && module.exports) ? require('./datos.js') : raiz.GymDatos; }
  function GR() { return (typeof module !== 'undefined' && module.exports) ? require('./rutinas.js') : raiz.GymRutinas; }
  const minutos = (ms) => Math.round(ms / 60000);
  function iniciar(data, rutinaId, fechaISO, ahora) {
    if (data.sesionActiva) throw new Error('Ya hay un entrenamiento en curso');
    const r = GR().buscar(data, rutinaId);
    const ejercicios = r ? r.ejercicios.map(e => ({ ejercicioId: e.ejercicioId, plan: { series: e.series, reps: e.reps, repsHasta: e.repsHasta, kg: e.kg, kgHasta: e.kgHasta }, series: [] })) : [];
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
  function agregarSerie(data, i) {
    const e = exigirActiva(data).ejercicios[i];
    if (!e) throw new Error('Ejercicio no existe');
    e.series.push({ kg: null, reps: null });
  }
  function actualizarSerie(data, i, j, campo, valor) {
    const e = exigirActiva(data).ejercicios[i];
    const s = e && e.series[j];
    if (!s) throw new Error('Serie no existe');
    if (campo !== 'kg' && campo !== 'reps') throw new Error('Campo inválido');
    if (valor === '' || valor === null || valor === undefined) { s[campo] = null; return; }
    const n = Number(valor);
    if (!isFinite(n) || n < 0) throw new Error('Valor inválido');
    s[campo] = campo === 'reps' ? Math.round(n) : n;
  }
  function quitarSerie(data, i, j) {
    exigirActiva(data).ejercicios[i].series.splice(j, 1);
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
    return sesion;
  }
  // Si la app se cerró con un entrenamiento en curso, el tiempo cuenta hasta el último latido
  function recuperar(data) {
    const s = data.sesionActiva;
    if (!s) return null;
    const cerrada = terminar(data, s.ultimoLatido || s.inicio);
    return cerrada;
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
      if (e && e.series.length) {
        const mejor = e.series.reduce((a, b) => ((b.kg || 0) > (a.kg || 0) ? b : a));
        return { kg: mejor.kg, reps: mejor.reps, fecha: hist[k].fecha };
      }
    }
    return null;
  }
  const API = { iniciar, latido, agregarEjercicio, agregarSerie, actualizarSerie, quitarSerie, quitarEjercicio, terminar, recuperar, iniciarCardio, terminarCardio, ultimaMarca };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.GymSesiones = API;
})(typeof window !== 'undefined' ? window : globalThis);
