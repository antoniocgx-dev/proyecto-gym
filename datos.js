(function (raiz) {
  'use strict';

  const CLAVE = 'gym-registro-v1';
  const VERSION = 1;
  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

  function vacio() {
    return {
      version: VERSION,
      ejercicios: [],
      rutinas: [],
      asignaciones: {},
      sesiones: [],
      cardio: [],
      peso: [],
      sesionActiva: null,
      cardioActivo: null,
      resumenes: {},
      perfil: { nombre: '' }
    };
  }

  function crearEjercicio(data, campos) {
    const nombre = String((campos && campos.nombre) || '').trim();
    if (!nombre) throw new Error('Escribe el nombre del ejercicio');
    if (nombre.length > 80) throw new Error('Nombre demasiado largo (máximo 80)');
    const grupo = String((campos && campos.grupo) || '');
    if (!grupo) throw new Error('Elige el grupo muscular');
    const ej = {
      id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      nombre: nombre, original: '', grupo: grupo, secundarios: [],
      equipo: String((campos && campos.equipo) || 'otro'), tipo: 'peso-reps', nicho: false, fuente: 'manual'
    };
    data.ejercicios.push(ej);
    return ej;
  }
  function completar(d) { return Object.assign(vacio(), d); }

  function pad(n) { return String(n).padStart(2, '0'); }

  function fechaISO(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function desdeISO(iso) {
    const [a, m, d] = iso.split('-').map(Number);
    return new Date(a, m - 1, d);
  }

  function sumarDias(iso, n) {
    const d = desdeISO(iso);
    d.setDate(d.getDate() + n);
    return fechaISO(d);
  }

  function diaSemana(iso) {
    const js = desdeISO(iso).getDay();
    return DIAS[(js + 6) % 7];
  }

  function lunesDe(iso) {
    const idx = DIAS.indexOf(diaSemana(iso));
    return sumarDias(iso, -idx);
  }

  function volumenSerie(serie) {
    return (Number(serie.kg) || 0) * (Number(serie.reps) || 0);
  }

  function volumenSesion(sesion) {
    return sesion.ejercicios.reduce((total, ej) =>
      total + ej.series.reduce((t, s) => t + volumenSerie(s), 0), 0);
  }

  function variacion(actual, anterior) {
    if (!anterior) return actual ? { tipo: 'nuevo' } : { tipo: 'sin-datos' };
    const pct = Math.round(((actual - anterior) / anterior) * 100);
    return { tipo: 'cambio', pct: pct };
  }

  function validar(data) {
    if (!data || typeof data !== 'object') throw new Error('Archivo vacío o inválido');
    if (data.version !== VERSION) throw new Error('Versión de respaldo no compatible: ' + data.version);
    const listas = ['ejercicios', 'rutinas', 'sesiones', 'cardio', 'peso'];
    for (const l of listas) {
      if (!Array.isArray(data[l])) throw new Error('Falta la lista ' + l);
    }
    if (typeof data.asignaciones !== 'object' || Array.isArray(data.asignaciones)) {
      throw new Error('Asignaciones inválidas');
    }
    for (const s of data.sesiones) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s.fecha)) throw new Error('Fecha inválida en sesión: ' + s.fecha);
    }
    return data;
  }

  function exportar(data) {
    return JSON.stringify(data, null, 2);
  }

  function importar(texto) {
    let parsed;
    try { parsed = JSON.parse(texto); } catch (e) { throw new Error('El archivo no es JSON válido'); }
    return completar(validar(parsed));
  }

  function cargar(almacen) {
    const raw = almacen.getItem(CLAVE);
    if (!raw) return vacio();
    try { return completar(validar(JSON.parse(raw))); } catch (e) { return vacio(); }
  }

  function guardar(almacen, data) {
    almacen.setItem(CLAVE, JSON.stringify(data));
  }

  function resumenSemana(data, lunesISO) {
    const fin = sumarDias(lunesISO, 5);
    const sesiones = data.sesiones.filter(s => s.fecha >= lunesISO && s.fecha <= fin);
    const cardio = data.cardio.filter(c => c.fecha >= lunesISO && c.fecha <= fin);
    return {
      inicio: lunesISO,
      fin: fin,
      dias: new Set(sesiones.map(s => s.fecha)).size,
      minutosEntreno: sesiones.reduce((t, s) => t + (s.duracionMin || 0), 0),
      minutosCardio: cardio.reduce((t, c) => t + (c.minutos || 0), 0),
      volumen: sesiones.reduce((t, s) => t + volumenSesion(s), 0)
    };
  }

  function comparar(data, lunesISO) {
    const actual = resumenSemana(data, lunesISO);
    const anterior = resumenSemana(data, sumarDias(lunesISO, -7));
    return {
      actual: actual,
      anterior: anterior,
      variacion: {
        dias: variacion(actual.dias, anterior.dias),
        minutosEntreno: variacion(actual.minutosEntreno, anterior.minutosEntreno),
        minutosCardio: variacion(actual.minutosCardio, anterior.minutosCardio),
        volumen: variacion(actual.volumen, anterior.volumen)
      }
    };
  }

  const API = {
    crearEjercicio, CLAVE, VERSION, DIAS, vacio, fechaISO, desdeISO, sumarDias, diaSemana, lunesDe,
    volumenSerie, volumenSesion, variacion, validar, exportar, importar,
    cargar, guardar, resumenSemana, comparar
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.GymDatos = API;
})(typeof window !== 'undefined' ? window : globalThis);
