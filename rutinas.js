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
  function agregarEjercicio(data, rutinaId, ejercicioId, series, reps) {
    const r = exigir(data, rutinaId);
    r.ejercicios.push({ ejercicioId: ejercicioId, series: limite(series, 1, 20, 3), reps: limite(reps, 1, 100, 10) });
    return r;
  }
  function actualizarPlan(data, rutinaId, indice, series, reps) {
    const r = exigir(data, rutinaId);
    const e = r.ejercicios[indice];
    if (!e) throw new Error('Ejercicio no existe en la rutina');
    e.series = limite(series, 1, 20, e.series);
    e.reps = limite(reps, 1, 100, e.reps);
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
  const API = { crear, buscar, renombrar, eliminar, agregarEjercicio, actualizarPlan, quitarEjercicio, asignar, rutinaDelDia };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.GymRutinas = API;
})(typeof window !== 'undefined' ? window : globalThis);
