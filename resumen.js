(function (raiz) {
  'use strict';
  function GD() { return (typeof module !== 'undefined' && module.exports) ? require('./datos.js') : raiz.GymDatos; }
  function GC() { return (typeof module !== 'undefined' && module.exports) ? require('./catalogo.js') : raiz.GymCatalogo; }
  const pad = n => String(n).padStart(2, '0');
  function ultimoDia(anio, mes0) { return new Date(anio, mes0 + 1, 0).getDate(); }
  function rangoSemana(lunes) { return { desde: lunes, hasta: GD().sumarDias(lunes, 5) }; }
  function rangoMes(anio, mes0) {
    return { desde: anio + '-' + pad(mes0 + 1) + '-01', hasta: anio + '-' + pad(mes0 + 1) + '-' + pad(ultimoDia(anio, mes0)) };
  }
  function rangoAnio(anio) { return { desde: anio + '-01-01', hasta: anio + '-12-31' }; }
  function mesAnterior(anio, mes0) { return mes0 === 0 ? [anio - 1, 11] : [anio, mes0 - 1]; }
  function periodo(data, r) {
    const G = GD(), C = GC();
    const ses = data.sesiones.filter(s => s.fecha >= r.desde && s.fecha <= r.hasta);
    const card = data.cardio.filter(c => c.fecha >= r.desde && c.fecha <= r.hasta);
    const grupos = {};
    const mapa = new Map(C.EJERCICIOS.concat(data.ejercicios || []).map(e => [e.id, e]));
    let series = 0, reps = 0, dropsets = 0;
    for (const s of ses) for (const e of s.ejercicios) {
      const ej = mapa.get(e.ejercicioId);
      const g = ej ? ej.grupo : null;
      for (const x of e.series) {
        series++; reps += x.reps || 0;
        if (x.ds) dropsets++;
        if (g) grupos[g] = (grupos[g] || 0) + 1;
      }
    }
    return {
      desde: r.desde, hasta: r.hasta,
      dias: new Set(ses.map(s => s.fecha)).size,
      sesiones: ses.length,
      minutosEntreno: ses.reduce((t, s) => t + (s.duracionMin || 0), 0),
      minutosCardio: card.reduce((t, c) => t + (c.minutos || 0), 0),
      volumen: ses.reduce((t, s) => t + G.volumenSesion(s), 0),
      series: series,
      dropsets: dropsets,
      reps: reps,
      grupos: grupos,
      prs: prsEn(data, r)
    };
  }
  // Récord: mejor kg por ejercicio dentro del periodo que supera cualquier marca anterior
  function prsEn(data, r) {
    const mejorAntes = {}, mejorEn = {};
    for (const s of data.sesiones) {
      for (const e of s.ejercicios) {
        for (const x of e.series) {
          if (!x.kg || x.ds) continue;
          if (s.fecha < r.desde) mejorAntes[e.ejercicioId] = Math.max(mejorAntes[e.ejercicioId] || 0, x.kg);
          else if (s.fecha <= r.hasta) {
            const cur = mejorEn[e.ejercicioId];
            if (!cur || x.kg > cur.kg) mejorEn[e.ejercicioId] = { ejercicioId: e.ejercicioId, kg: x.kg, reps: x.reps, fecha: s.fecha };
          }
        }
      }
    }
    return Object.values(mejorEn).filter(m => mejorAntes[m.ejercicioId] !== undefined && m.kg > mejorAntes[m.ejercicioId]);
  }
  function comparar(data, actual, anterior) {
    const V = GD().variacion;
    const a = periodo(data, actual), b = periodo(data, anterior);
    return {
      actual: a, anterior: b,
      cambios: {
        dias: V(a.dias, b.dias), sesiones: V(a.sesiones, b.sesiones),
        minutosEntreno: V(a.minutosEntreno, b.minutosEntreno),
        minutosCardio: V(a.minutosCardio, b.minutosCardio),
        volumen: V(a.volumen, b.volumen), series: V(a.series, b.series), reps: V(a.reps, b.reps)
      }
    };
  }
  function semanaComparada(data, lunes) {
    const G = GD();
    return comparar(data, rangoSemana(lunes), rangoSemana(G.sumarDias(lunes, -7)));
  }
  function mesComparado(data, anio, mes0) {
    const [pa, pm] = mesAnterior(anio, mes0);
    return comparar(data, rangoMes(anio, mes0), rangoMes(pa, pm));
  }
  function anioComparado(data, anio) {
    return comparar(data, rangoAnio(anio), rangoAnio(anio - 1));
  }
  // Congela los resúmenes semanales de semanas ya cerradas (el domingo ya pasó).
  // La semana actual se calcula en vivo hasta que termine.
  function cerrarSemanas(data, hoyISO, maximo) {
    const G = GD();
    const lunesHoy = G.lunesDe(hoyISO);
    const primera = data.sesiones.length ? G.lunesDe(data.sesiones.map(s => s.fecha).sort()[0]) : null;
    if (!primera) return 0;
    let creados = 0, lunes = G.sumarDias(lunesHoy, -7);
    const tope = maximo || 12;
    while (lunes >= primera && creados < tope) {
      if (!data.resumenes[lunes]) {
        data.resumenes[lunes] = semanaComparada(data, lunes);
        data.resumenes[lunes].cerradaEl = hoyISO;
        creados++;
      }
      lunes = G.sumarDias(lunes, -7);
    }
    return creados;
  }
  function semanaConFoto(data, lunes, hoyISO) {
    const G = GD();
    const cerrada = data.resumenes[lunes];
    if (cerrada) return cerrada;
    return semanaComparada(data, lunes);
  }
  // Calendario mensual: una celda por día con sus sesiones y cardio
  function diasDelMes(data, anio, mes0) {
    const G = GD();
    const n = ultimoDia(anio, mes0);
    const dias = [];
    for (let i = 1; i <= n; i++) {
      const fecha = anio + '-' + pad(mes0 + 1) + '-' + pad(i);
      dias.push({
        fecha: fecha,
        sesiones: data.sesiones.filter(s => s.fecha === fecha),
        cardio: data.cardio.filter(c => c.fecha === fecha),
        hoyFecha: null
      });
    }
    // Primer día de la cuadrícula: lunes = 0
    const primerDia = (new Date(anio, mes0, 1).getDay() + 6) % 7;
    return { dias: dias, huecos: primerDia };
  }
  // Racha: días seguidos con entreno, contando hoy o ayer como inicio
  function racha(data, hoyISO) {
    const G = GD();
    const fechas = new Set(data.sesiones.map(s => s.fecha));
    let cursor = fechas.has(hoyISO) ? hoyISO : G.sumarDias(hoyISO, -1);
    let n = 0;
    while (fechas.has(cursor)) { n++; cursor = G.sumarDias(cursor, -1); }
    return n;
  }
  function estadoHoy(data, hoyISO) {
    const G = GD();
    const lunes = G.lunesDe(hoyISO);
    const fechas = data.sesiones.map(s => s.fecha).sort();
    const semana = new Set(fechas.filter(f => f >= lunes && f <= hoyISO));
    const ultima = fechas.length ? fechas[fechas.length - 1] : null;
    let diasDesdeUltimo = null;
    if (ultima) {
      const a = G.desdeISO(hoyISO), b = G.desdeISO(ultima);
      diasDesdeUltimo = Math.round((a - b) / 86400000);
    }
    return { racha: racha(data, hoyISO), diasEstaSemana: semana.size, diasDesdeUltimo: diasDesdeUltimo };
  }
  const API = { racha, estadoHoy, diasDelMes, rangoSemana, rangoMes, rangoAnio, periodo, comparar, semanaComparada, mesComparado, anioComparado, cerrarSemanas, semanaConFoto, prsEn };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.GymResumen = API;
})(typeof window !== 'undefined' ? window : globalThis);
