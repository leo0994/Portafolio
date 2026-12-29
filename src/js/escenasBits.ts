// Las cuatro animaciones de Experiencia. Cada escena se dibuja en un lienzo
// diminuto de LADO x LADO y dibujoBits.ts convierte cada píxel en un 0 o un 1:
// la transparencia es el brillo y el color se conserva.
import { LOGOS } from "./logosTecnologia";

export const LADO = 56;

type Lapiz = CanvasRenderingContext2D;
export type Tonos = { claro: boolean; luz: string; resalte: string };
export type Escena = {
  dura: number; // segundos
  quieta: number; // el momento que se muestra con "reducir movimiento"
  dibujar: (c: Lapiz, s: number, tonos: Tonos) => void;
};

const suave = (x: number) => {
  const p = Math.min(1, Math.max(0, x));
  return p * p * (3 - 2 * p);
};
/** De 0 a 1 entre los segundos a y b. */
const entre = (s: number, a: number, b: number) => suave((s - a) / (b - a));
const mezcla = (a: number, b: number, p: number) => a + (b - a) * p;

function caja(
  c: Lapiz,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[] = 0,
) {
  if (w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function borrar(c: Lapiz, x: number, y: number, w: number, h: number, r = 0) {
  c.save();
  c.globalAlpha = 1;
  c.globalCompositeOperation = "destination-out";
  caja(c, "#000", x, y, w, h, r);
  c.restore();
}

function marco(c: Lapiz, color: string, x: number, y: number, w: number, h: number, r = 0) {
  if (w <= 2 || h <= 2) return;
  caja(c, color, x, y, w, h, r);
  borrar(c, x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1));
}

function linea(c: Lapiz, color: string, ancho: number, ...puntos: number[]) {
  c.strokeStyle = color;
  c.lineWidth = ancho;
  c.beginPath();
  for (let i = 0; i < puntos.length; i += 2) c.lineTo(puntos[i], puntos[i + 1]);
  c.stroke();
}

function dentro(c: Lapiz, x: number, y: number, w: number, h: number, pintar: () => void) {
  if (w <= 0 || h <= 0) return;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  pintar();
  c.restore();
}

const trazos = new Map<string, Path2D>();
const DELGADOS = ["puppeteer", "react", "firebase", "node"]; // se repasan para que brillen
function logo(
  c: Lapiz,
  nombre: keyof typeof LOGOS,
  tonos: Tonos,
  cx: number,
  cy: number,
  lado: number,
  alfa = 1,
) {
  if (lado < 1 || alfa <= 0) return;
  if (!trazos.has(nombre)) trazos.set(nombre, new Path2D(LOGOS[nombre].trazo));
  c.save();
  c.globalAlpha = alfa;
  c.translate(cx - lado / 2, cy - lado / 2);
  c.scale(lado / 24, lado / 24);
  c.fillStyle = tonos.claro ? LOGOS[nombre].claro : LOGOS[nombre].oscuro;
  c.fill(trazos.get(nombre)!);
  if (DELGADOS.includes(nombre)) c.fill(trazos.get(nombre)!);
  c.restore();
}

type Punto = [x: number, y: number];

/**
 * Los logos salen de `origen` uno por uno, se quedan en fila arriba y al final
 * giran juntos hasta fundirse en `destino`.
 */
function fundirLogos(
  c: Lapiz,
  s: number,
  tonos: Tonos,
  nombres: readonly (keyof typeof LOGOS)[],
  o: { desde: number; turno: number; funde: number; origen: Punto; grande: Punto; lado: number; destino: Punto },
) {
  const fila = 13;
  nombres.forEach((nombre, i) => {
    const t = s - o.desde - i * o.turno;
    if (t < 0) return;
    const sale = suave(t / 0.35);
    const guarda = entre(t, o.turno - 0.3, o.turno);
    const junta = entre(s, o.funde, o.funde + 0.9);
    if (junta === 1) return;
    const sitio: Punto = [28 + (i - (nombres.length - 1) / 2) * (fila + 1), 7];
    let x = mezcla(mezcla(o.origen[0], o.grande[0], sale), sitio[0], guarda);
    let y = mezcla(mezcla(o.origen[1], o.grande[1], sale), sitio[1], guarda);
    let lado = mezcla(mezcla(4, o.lado, sale), fila, guarda);
    if (junta) {
      // espiral hacia el centro
      const giro = junta * 4 + (i * 2 * Math.PI) / nombres.length;
      const radio = 13 * Math.sin(Math.PI * Math.min(1, junta * 1.1)) * (1 - junta);
      x = mezcla(x, o.destino[0], junta) + Math.cos(giro) * radio;
      y = mezcla(y, o.destino[1], junta) + Math.sin(giro) * radio;
      lado = mezcla(lado, 7, junta);
    } else if (guarda < 1) borrar(c, x - lado / 2 - 1, y - lado / 2 - 1, lado + 2, lado + 2, 4);
    logo(c, nombre, tonos, x, y, lado, sale);
  });
  // destello de la fusión
  const chispa = Math.sin(Math.PI * Math.min(1, Math.max(0, (s - o.funde - 0.7) / 0.6)));
  if (chispa <= 0) return;
  c.globalAlpha = chispa * 0.9;
  c.fillStyle = tonos.resalte;
  c.beginPath();
  c.arc(o.destino[0], o.destino[1], 2 + 8 * chispa, 0, 7);
  c.fill();
  c.globalAlpha = 1;
}

// ---------- 1. La tienda: los logos salen de la laptop, se funden y abre la web ----------

const PILA = ["astro", "preact", "typescript", "firebase"] as const;

function webTienda(c: Lapiz, s: number, claro: boolean, x: number, y: number, w: number) {
  // Los colores de la tienda real; en el tema claro, su versión clara.
  const ORO = claro ? "#c78500" : "#f0b83c";
  const CREMA = claro ? "#4a2f08" : "#fff1cf";
  const SUAVE = claro ? "rgba(74,47,8,.45)" : "rgba(255,241,207,.5)";
  const TARJETA = claro ? "rgba(74,47,8,.14)" : "rgba(255,241,207,.28)";
  const LISTO = claro ? "#1f9d45" : "#6fdc7a";
  const baja = 23 * entre(s, 8, 9);
  const pulsa = s > 10.3;
  caja(c, claro ? "rgba(199,133,0,.1)" : "rgba(74,48,16,.8)", x, y, w, 60);
  c.save();
  c.translate(x, y - baja);
  // portada
  caja(c, CREMA, 4, 12, 19, 3);
  caja(c, CREMA, 4, 16.5, 15, 3);
  caja(c, SUAVE, 4, 22, 18, 1);
  caja(c, SUAVE, 4, 24, 14, 1);
  caja(c, ORO, 4, 27, 12, 4, 1);
  if (claro) marco(c, CREMA, 29, 10, 14, 21, 2);
  else caja(c, CREMA, 29, 10, 14, 21, 2);
  for (let i = 0; i < 4; i++)
    caja(c, i === 0 ? ORO : "#a9782a", 31 + (i % 2) * 5.5, 13 + (i >> 1) * 7, 4.5, 5.5);
  caja(c, ORO, 31, 27, 10, 2);
  // productos
  for (let i = 0; i < 3; i++) {
    const cx = 3 + i * 15;
    caja(c, TARJETA, cx, 35, 13, 21, 1);
    caja(c, ["#e8743b", "#7fbf5a", "#d9534f"][i], cx + 3, 37, 7, 8, i === 1 ? 3 : 1);
    caja(c, CREMA, cx + 2, 47, 9, 1);
    const elegido = i === 1 && pulsa;
    caja(c, elegido ? LISTO : ORO, cx + 2, 50, 9, 4, 1);
  }
  c.restore();
  // barra de arriba, siempre visible, con el carrito que se llena
  borrar(c, x, y, w, 7);
  caja(c, claro ? "rgba(199,133,0,.25)" : "#3b2608", x, y, w, 7);
  caja(c, ORO, x, y, w, 1);
  caja(c, ORO, x + 3, y + 2.5, 3, 3);
  caja(c, CREMA, x + 8, y + 3.5, 11, 1);
  caja(c, CREMA, x + w - 9, y + 3, 5, 3);
  if (pulsa) caja(c, LISTO, x + w - 6, y + 1.5, 4, 4, 2);
  // cursor
  const p = entre(s, 9.1, 10.1);
  const toca = s > 10.2 && s < 10.45 ? 1 : 0;
  const mx = x + mezcla(40, 26, p);
  const my = y + mezcla(33, 29, p) + toca;
  c.globalAlpha = entre(s, 8.8, 9.1);
  c.fillStyle = claro ? "#0b1b2e" : "#ffffff";
  c.beginPath();
  for (const [px, py] of [[0, 0], [0, 7], [2, 5.4], [5.4, 5.2]]) c.lineTo(mx + px, my + py);
  c.fill();
  c.globalAlpha = 1;
}

const tienda: Escena = {
  dura: 12.6,
  quieta: 7.6,
  dibujar(c, s, tonos) {
    const abre = entre(s, 0, 0.7);
    const crece = entre(s, 5.7, 6.3);
    const w = mezcla(34, 50, crece);
    const h = mezcla(20, 38, crece) * abre;
    const x = (LADO - w) / 2;
    const y = 50 - h;
    marco(c, tonos.luz, x, y, w, h, 2);
    caja(c, tonos.luz, x - 3, 50, w + 6, 3, [0, 0, 2, 2]);
    borrar(c, 24, 50, 8, 1);

    if (s < 6.3) {
      caja(c, tonos.luz, x + 4, 45, (w - 8) * Math.min(1, Math.max(0, (s - 0.8) / 4)), 2);
      fundirLogos(c, s, tonos, PILA, {
        desde: 0.7, turno: 1, funde: 4.8, origen: [28, 42], grande: [28, 22], lado: 24, destino: [28, 38],
      });
      return;
    }
    const enciende = entre(s, 6.2, 6.8);
    dentro(c, x + 1, y + 1, w - 2, (h - 2) * enciende, () => webTienda(c, s, tonos.claro, x + 1, y + 1, w - 2));
  },
};

// ---------- 2. Mensajes: Puppeteer mueve los hilos de una sesión de WhatsApp ----------

const MENSAJES = [
  { sale: 4.6, mio: false, ancho: 15 },
  { sale: 5.8, mio: true, ancho: 17 },
  { sale: 7.4, mio: false, ancho: 11 },
  { sale: 8.6, mio: true, ancho: 14 },
];

const mensajes: Escena = {
  dura: 11.6,
  quieta: 11,
  dibujar(c, s, tonos) {
    const sube = entre(s, 1.3, 1.9);
    const tira = MENSAJES.reduce(
      (n, m) => n + (m.mio ? Math.sin(Math.PI * Math.min(1, Math.max(0, (s - m.sale + 0.25) / 0.5))) : 0),
      0,
    );
    const mando = mezcla(28, 8, sube) - tira * 1.5;
    const telefono = mezcla(58, 20, entre(s, 1.9, 2.7)) - tira;

    // hilos
    const hilos = entre(s, 1.8, 2.3);
    if (hilos)
      [-11, 0, 11].forEach((dx, i) => {
        const vaiven = Math.sin(s * 2.2 + i) * 0.8;
        const fin = mezcla(mando + 7, telefono, hilos);
        linea(c, tonos.luz, 1, 28 + dx * 0.5, mando + 7, 28 + dx * 0.8 + vaiven, (mando + fin) / 2 + 3, 28 + dx, fin);
      });

    // teléfono
    const x = 13;
    const verde = tonos.claro ? "#128c4b" : "#2fe071";
    borrar(c, x, telefono, 30, 50, 4);
    marco(c, tonos.luz, x, telefono, 30, 50, 4);
    if (s > 2.6)
      dentro(c, x + 1, telefono + 1, 28, 48, () => {
        const inicio = entre(s, 2.7, 3.1) - entre(s, 3.8, 4.1);
        logo(c, "whatsapp", tonos, 28, telefono + 18, 24 * inicio, inicio);
        const chat = entre(s, 4, 4.4);
        if (!chat) return;
        c.globalAlpha = chat;
        caja(c, verde, x + 1, telefono + 1, 28, 5);
        borrar(c, x + 3, telefono + 2, 3, 3, 1.5);
        borrar(c, x + 8, telefono + 3, 9, 1);
        c.globalAlpha = 1;
        MENSAJES.forEach((m, i) => {
          const llega = entre(s, m.sale, m.sale + 0.35);
          if (!llega) return;
          const mx = m.mio ? x + 28 - m.ancho : x + 2;
          const my = telefono + 8 + i * 7 + 3 * (1 - llega);
          c.globalAlpha = llega * (m.mio ? 0.85 : 0.6);
          caja(c, m.mio ? verde : tonos.luz, mx, my, m.ancho, 5.5, 2);
          borrar(c, mx + 2, my + 2, m.ancho - (m.mio ? 9 : 4), 1.2);
          c.globalAlpha = 1;
          if (!m.mio) return;
          borrar(c, mx + m.ancho - 7, my + 1, 6, 4);
          const leido = s > m.sale + 1.1;
          for (let k = 0; k < (s > m.sale + 0.7 ? 2 : 1); k++) {
            const px = mx + m.ancho - 6.5 + k * 2;
            linea(c, leido ? tonos.resalte : tonos.luz, 0.9, px, my + 3, px + 1, my + 4.2, px + 3, my + 1.5);
          }
        });
      });

    // el logo de Puppeteer es el mando de la marioneta
    const llega = entre(s, 0, 0.5);
    const lado = mezcla(38, 15, sube) * mezcla(0.5, 1, llega);
    if (sube > 0.5) borrar(c, 28 - lado / 2, mando - lado / 2, lado, lado, 2);
    logo(c, "puppeteer", tonos, 28, mando, lado, llega);
  },
};

// ---------- 3. Ajedrez: logos, el caballo, el tablero y una partida ----------

const CABALLO = [
  [9, 0], [11, 4], [16, 5], [20, 9], [22, 15], [22, 23], [6, 23], [7, 19], [12, 15],
  [12, 12], [8, 13], [5, 16], [2, 15], [1, 12], [5, 7], [7, 4],
];

const PIEZAS: Record<string, string[]> = {
  p: [".....", ".....", "..#..", ".###.", "..#..", ".###."],
  t: ["#.#.#", "#####", ".###.", ".###.", ".###.", "#####"],
  c: ["..#..", ".###.", "####.", "#.##.", ".###.", "#####"],
  a: ["..#..", ".###.", ".#.#.", ".###.", "..#..", "#####"],
  d: ["#.#.#", "#.#.#", "#####", ".###.", ".###.", "#####"],
  r: ["..#..", ".###.", "..#..", "#####", ".###.", "#####"],
};
const FONDO = "tcadract";
const CASA = 6; // casillas de bits por casa del tablero
// Mate del pastor: e4 e5, Dh5 Cc6, Ac4 Cf6, Dxf7#. [columna, fila] desde arriba.
const JUGADAS = [
  [4, 6, 4, 4], [4, 1, 4, 3], [3, 7, 7, 3], [1, 0, 2, 2], [5, 7, 2, 4], [6, 0, 5, 2], [7, 3, 5, 1],
];
const TABLERO = 5.6; // segundo en que empieza a armarse
const JUEGA = 7.8; // segundo de la primera jugada
const TURNO = 0.8;
const EQUIPO = ["angular", "typescript", "springboot"] as const;

function pieza(c: Lapiz, tipo: string, color: string, x: number, y: number) {
  c.fillStyle = color;
  PIEZAS[tipo].forEach((renglon, j) =>
    [...renglon].forEach((punto, i) => {
      if (punto === "#") c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
    }),
  );
}

const ajedrez: Escena = {
  dura: 15.8,
  quieta: 11.9,
  dibujar(c, s, tonos) {
    const negras = tonos.claro ? "#c05600" : "#ffb52e";
    if (s < 5)
      fundirLogos(c, s, tonos, EQUIPO, {
        desde: 0, turno: 1.05, funde: 3.3, origen: [28, 34], grande: [28, 34], lado: 34, destino: [28, 30],
      });
    const salto = entre(s, 4.1, 4.5);
    if (salto && s < TABLERO + 0.4) {
      const y = 7 - 9 * Math.sin(Math.PI * Math.min(1, (s - 4.1) / 0.7));
      c.globalAlpha = salto * (1 - entre(s, TABLERO, TABLERO + 0.4));
      c.fillStyle = tonos.luz;
      c.beginPath();
      for (const [px, py] of CABALLO) c.lineTo(10 + px * 1.55, y + py * 1.55);
      c.fill();
      caja(c, tonos.luz, 16, y + 37.5, 32, 4, 1);
      borrar(c, 21, y + 10, 3, 3);
      c.globalAlpha = 1;
    }
    if (s < TABLERO) return;
    c.translate((LADO - 8 * CASA) / 2, (LADO - 8 * CASA) / 2);

    // el tablero se arma en diagonal
    const hechas = Math.floor((s - JUEGA) / TURNO);
    const ultima = JUGADAS[Math.min(hechas, JUGADAS.length - 1)];
    const mate = s > JUEGA + JUGADAS.length * TURNO;
    for (let f = 0; f < 8; f++)
      for (let k = 0; k < 8; k++) {
        const sale = entre(s, TABLERO + (f + k) * 0.05, TABLERO + 0.3 + (f + k) * 0.05);
        const marcada =
          hechas >= 0 && ((ultima[0] === k && ultima[1] === f) || (ultima[2] === k && ultima[3] === f));
        const jaque = mate && f === 0 && k === 4;
        c.globalAlpha = sale * (jaque ? 0.45 + 0.25 * Math.sin(s * 5) : marcada ? 0.42 : (f + k) % 2 ? 0.2 : 0);
        caja(c, jaque ? "#ff4d6d" : marcada ? "#4ade80" : tonos.luz, k * CASA, f * CASA, CASA, CASA);
      }
    c.globalAlpha = 1;

    // posición después de las jugadas ya hechas; la que está en curso se desliza
    const piezas: { tipo: string; blanca: boolean; x: number; y: number }[] = [];
    for (let k = 0; k < 8; k++)
      piezas.push(
        { tipo: FONDO[k], blanca: false, x: k, y: 0 },
        { tipo: "p", blanca: false, x: k, y: 1 },
        { tipo: "p", blanca: true, x: k, y: 6 },
        { tipo: FONDO[k], blanca: true, x: k, y: 7 },
      );
    JUGADAS.forEach(([x0, y0, x1, y1], i) => {
      const p = entre(s, JUEGA + i * TURNO, JUEGA + i * TURNO + 0.4);
      if (!p) return;
      const mueve = piezas.find((q) => q.x === x0 && q.y === y0)!;
      const come = piezas.findIndex((q) => q !== mueve && q.x === x1 && q.y === y1);
      if (come >= 0 && p > 0.7) piezas.splice(come, 1);
      mueve.x = mezcla(x0, x1, p);
      mueve.y = mezcla(y0, y1, p);
    });
    for (const q of piezas) {
      const cae = entre(s, TABLERO + 0.8 + q.x * 0.07, TABLERO + 1.3 + q.x * 0.07);
      if (!cae) continue;
      const y = q.y * CASA + (q.blanca ? 1 : -1) * 12 * (1 - cae);
      c.globalAlpha = cae;
      borrar(c, Math.round(q.x * CASA), Math.round(y), 5, 6, 1);
      pieza(c, q.tipo, q.blanca ? tonos.resalte : negras, q.x * CASA, y);
    }
    c.globalAlpha = 1;
  },
};

// ---------- 4. Aplicación completa: cada logo se vuelve una capa ----------

const capas: Escena = {
  dura: 13,
  quieta: 11.8,
  dibujar(c, s, tonos) {
    // Datos que ya volvieron a la pantalla: cada uno levanta una barra.
    const VIAJE = 1.7;
    const pide = 5.6;
    const vuelta = Math.floor((s - pide) / VIAJE);
    const p = (s - pide) / VIAJE - vuelta;

    const ventana = entre(s, 0.9, 1.4);
    if (ventana) {
      c.globalAlpha = ventana;
      marco(c, tonos.luz, 5, 1, 46, 23, 2);
      caja(c, tonos.luz, 5, 1, 46, 4, [2, 2, 0, 0]);
      for (let i = 0; i < 3; i++) borrar(c, 7 + i * 3, 2, 2, 2, 1);
      c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        const alto = [8, 12, 10, 15][i] * entre(s, pide + (i + 0.95) * VIAJE, pide + (i + 1.2) * VIAJE);
        caja(c, "rgba(127,127,127,.35)", 27 + i * 5.5, 21, 4, 1);
        caja(c, i === 3 ? tonos.resalte : tonos.luz, 27 + i * 5.5, 22 - alto, 4, alto);
      }
    }

    // cables, servidores y base de datos
    const base = entre(s, 4.4, 5);
    if (base) {
      caja(c, tonos.luz, 27.5, 24, 1, 5 * base);
      caja(c, tonos.luz, 27.5, 43, 1, 3 * base);
    }
    ([
      ["node", 1.9, 29],
      ["dotnet", 3.4, 36],
    ] as const).forEach(([nombre, desde, y]) => {
      const listo = entre(s, desde + 0.8, desde + 1.2);
      if (!listo) return;
      c.globalAlpha = listo;
      marco(c, tonos.luz, 12, y, 32, 7, 1);
      logo(c, nombre, tonos, 17, y + 3.5, 6, listo);
      caja(c, tonos.luz, 23, y + 3, 11, 1);
      const activo = vuelta >= 0 && ((p > 0.15 && p < 0.35) || (p > 0.6 && p < 0.8));
      c.globalAlpha = activo ? 1 : 0.35;
      caja(c, activo ? "#4ade80" : tonos.luz, 39, y + 2.5, 2, 2);
      c.globalAlpha = 1;
    });
    if (base) {
      c.globalAlpha = base;
      const y = 47 + 6 * (1 - base);
      caja(c, tonos.luz, 18, y, 20, 7);
      for (const cy of [y, y + 7]) {
        c.beginPath();
        c.ellipse(28, cy, 10, 1.8, 0, 0, 7);
        c.fill();
      }
      borrar(c, 18, y + 2.6, 20, 0.9);
      borrar(c, 18, y + 5.4, 20, 0.9);
      c.globalAlpha = 1;
    }

    // la petición baja y la respuesta sube
    if (vuelta >= 0 && vuelta < 4) {
      const y = mezcla(20, 48, suave(p / 0.45) - suave((p - 0.5) / 0.45));
      borrar(c, 25, y - 1, 6, 5);
      caja(c, p < 0.48 ? tonos.resalte : "#4ade80", 26, y, 4, 3);
    }

    // los logos entran grandes y se encogen hasta su capa
    const entra = (nombre: keyof typeof LOGOS, desde: number, x: number, y: number, lado: number) => {
      const k = entre(s, desde, desde + 0.35);
      const cae = entre(s, desde + 0.75, desde + 1.15);
      if (!k || (cae === 1 && lado < 10)) return;
      const tam = mezcla((desde < 1 ? 36 : 29) * k, lado, cae);
      const cx = mezcla(28, x, cae);
      const cy = mezcla(desde < 1 ? 28 : 40.5, y, cae);
      if (cae < 1) borrar(c, cx - tam / 2 - 1, cy - tam / 2 - 1, tam + 2, tam + 2, 4);
      logo(c, nombre, tonos, cx, cy, tam, k);
    };
    entra("react", 0, 16, 14.5, 15);
    entra("node", 1.9, 17, 32.5, 6);
    entra("dotnet", 3.4, 17, 39.5, 6);
  },
};

/** Mismo orden que las etapas de Experience.astro. */
export const ESCENAS: Escena[] = [tienda, mensajes, ajedrez, capas];
