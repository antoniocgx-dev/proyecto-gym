(function (raiz) {
  'use strict';
  function GD() { return (typeof module !== 'undefined' && module.exports) ? require('./datos.js') : raiz.GymDatos; }
  function nuevoId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function limite(n, min, max, def) {
    const v = parseInt(n, 10);
    if (isNaN(v)) return def;
    return Math.max(min, Math.min(max, v));
  }
  function buscar(data, id) { return data.rutinas.find(r => r.id === id) || null; }
  function exigir(data, id) {
    const r = buscar(data, id);
    if (!r) throw new Error('La rutina no existe');
    return r;
  }
  function crear(data, nombre) {
    const r = { id: nuevoId('r'), nombre: (nombre || '').trim() || 'Rutina sin nombre', ejercicios: [] };
    data.rutinas.push(r);
    return r;
  }
  function renombrar(data, id, nombre) {
    const r = exigir(data, id);
    r.nombre = (nombre || '').trim() || r.nombre;
    return r;
  }
  function eliminar(data, id) {
    data.rutinas = data.rutinas.filter(r => r.id !== id);
    for (const d of Object.keys(data.asignaciones)) {
      if (data.asignaciones[d] === id) delete data.asignaciones[d];
    }
  }
  function numOpt(v, min, max) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!isFinite(n)) return null;
    return Math.max(min, Math.min(max, n));
  }
  // Normaliza un plan: series, reps (y hasta), kg (y hasta). Los campos "hasta" son opcionales.
  const DESCANSOS = [30, 45, 60, 90, 120, 180, 300];
  function descansoValido(v) {
    const n = Number(v);
    if (!isFinite(n)) return 90;
    return DESCANSOS.reduce((mejor, d) => Math.abs(d - n) < Math.abs(mejor - n) ? d : mejor, DESCANSOS[0]);
  }
  function normalizar(p) {
    return {
      descanso: descansoValido(p.descanso === undefined || p.descanso === null ? 90 : p.descanso),
      series: limite(p.series, 1, 20, 3),
      reps: limite(p.reps, 1, 100, 10),
      repsHasta: (function () { const v = numOpt(p.repsHasta, 1, 100); return v === null ? null : Math.round(v); })(),
      kg: numOpt(p.kg, 0, 1000),
      kgHasta: numOpt(p.kgHasta, 0, 1000)
    };
  }
  // Sin plan explícito, un ejercicio nuevo hereda el plan del último de la rutina
  function agregarEjercicio(data, rutinaId, ejercicioId, plan) {
    const r = exigir(data, rutinaId);
    const ult = r.ejercicios[r.ejercicios.length - 1];
    const base = ult
      ? { series: ult.series, reps: ult.reps, repsHasta: ult.repsHasta, kg: ult.kg, kgHasta: ult.kgHasta, descanso: ult.descanso }
      : { series: 3, reps: 10, repsHasta: null, kg: null, kgHasta: null, descanso: 90 };
    const combinado = Object.assign({}, base, plan || {});
    r.ejercicios.push(Object.assign({ ejercicioId: ejercicioId }, normalizar(combinado)));
    return r;
  }
  function actualizarPlan(data, rutinaId, indice, cambios) {
    const r = exigir(data, rutinaId);
    const e = r.ejercicios[indice];
    if (!e) throw new Error('Ejercicio no existe en la rutina');
    const actual = { series: e.series, reps: e.reps, repsHasta: e.repsHasta, kg: e.kg, kgHasta: e.kgHasta, descanso: e.descanso };
    const nuevo = Object.assign({}, actual);
    for (const k of Object.keys(cambios || {})) {
      if (k in actual) nuevo[k] = cambios[k];
    }
    // Campos vacíos en series o reps conservan el valor actual
    if (nuevo.series === '' || nuevo.series === null) nuevo.series = actual.series;
    if (nuevo.reps === '' || nuevo.reps === null) nuevo.reps = actual.reps;
    Object.assign(e, normalizar(nuevo));
    return r;
  }
  function quitarEjercicio(data, rutinaId, indice) {
    const r = exigir(data, rutinaId);
    r.ejercicios.splice(indice, 1);
    return r;
  }
  function asignar(data, dia, rutinaId) {
    const G = GD();
    if (!G.DIAS.includes(dia)) throw new Error('Día inválido: ' + dia);
    if (dia === 'domingo') throw new Error('El domingo es descanso');
    if (!rutinaId) { delete data.asignaciones[dia]; return; }
    exigir(data, rutinaId);
    data.asignaciones[dia] = rutinaId;
  }
  function rutinaDelDia(data, fechaISO) {
    const G = GD();
    const dia = G.diaSemana(fechaISO);
    if (dia === 'domingo') return null;
    const id = data.asignaciones[dia];
    return id ? buscar(data, id) : null;
  }
  const API = { DESCANSOS, crear, buscar, renombrar, eliminar, agregarEjercicio, actualizarPlan, quitarEjercicio, asignar, rutinaDelDia, normalizar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.GymRutinas = API;
})(typeof window !== 'undefined' ? window : globalThis);
