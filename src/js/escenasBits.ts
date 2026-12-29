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
  tranquila?: boolean; // casi no se mueve: le bastan pocos cuadros por segundo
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

// Letras de 5 bits de alto para los nombres de las tecnologías.
const LETRAS: Record<string, string> = {
  A: "### #.# ### #.# #.#", B: "##. #.# ##. #.# ###", C: "### #.. #.. #.. ###",
  D: "##. #.# #.# #.# ##.", E: "### #.. ##. #.. ###", F: "### #.. ##. #.. #..",
  G: "### #.. #.# #.# ###", I: "# # # # #", J: "..# ..# ..# #.# ###",
  L: "#.. #.. #.. #.. ###", N: "#..# ##.# #.## #..# #..#", O: "### #.# #.# #.# ###",
  P: "### #.# ### #.. #..", Q: ".##. #..# #..# #.#. .#.#", R: "### #.# ##. #.# #.#",
  S: "### #.. ### ..# ###", T: "### .#. .#. .#. .#.", U: "#.# #.# #.# #.# ###",
  Y: "#.# #.# ### .#. .#.", ".": ". . . . #", " ": ". . . . .",
};

/** Escribe un nombre centrado en cx, con y en el borde de arriba. */
function texto(c: Lapiz, color: string, palabra: string, cx: number, y: number, alfa = 1) {
  if (alfa <= 0) return;
  const letras = [...palabra].map((l) => LETRAS[l].split(" "));
  let x = Math.round(cx - (letras.reduce((n, l) => n + l[0].length + 1, 0) - 1) / 2);
  c.save();
  c.globalAlpha = alfa;
  c.fillStyle = color;
  for (const letra of letras) {
    letra.forEach((renglon, j) =>
      [...renglon].forEach((punto, i) => {
        if (punto === "#") c.fillRect(x + i, Math.round(y) + j, 1, 1);
      }),
    );
    x += letra[0].length + 1;
  }
  c.restore();
}

export type NombreLogo = keyof typeof LOGOS | "dotnet";
const NOMBRES: Partial<Record<NombreLogo, string>> = {
  astro: "ASTRO", preact: "PREACT", typescript: "TYPESCRIPT", firebase: "FIREBASE", angular: "ANGULAR",
  springboot: "SPRING BOOT", react: "REACT", node: "NODE.JS", dotnet: ".NET",
};

const trazos = new Map<string, Path2D>();
const DELGADOS = ["react", "node"]; // se engruesan para que se reconozcan
function logo(
  c: Lapiz,
  nombre: NombreLogo,
  tonos: Tonos,
  cx: number,
  cy: number,
  lado: number,
  alfa = 1,
) {
  if (lado < 1 || alfa <= 0) return;
  c.save();
  c.globalAlpha = alfa;
  if (nombre === "dotnet") {
    // Su logo son letras: con las de aquí se leen mejor que reducidas.
    caja(c, "#6d47ea", cx - lado / 2, cy - lado / 2, lado, lado, lado / 7);
    if (lado >= 13) texto(c, "#ffffff", lado < 16 ? "NET" : ".NET", cx, cy - 2.5, alfa);
    c.restore();
    return;
  }
  if (!trazos.has(nombre)) trazos.set(nombre, new Path2D(LOGOS[nombre].trazo));
  c.translate(cx - lado / 2, cy - lado / 2);
  c.scale(lado / 24, lado / 24);
  c.fillStyle = c.strokeStyle = tonos.claro ? LOGOS[nombre].claro : LOGOS[nombre].oscuro;
  c.fill(trazos.get(nombre)!);
  if (DELGADOS.includes(nombre)) {
    c.lineWidth = 0.7;
    c.stroke(trazos.get(nombre)!);
  }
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
  nombres: readonly NombreLogo[],
  o: { nombreY: number; desde: number; turno: number; funde: number; origen: Punto; grande: Punto; lado: number; destino: Punto },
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
    texto(c, tonos.resalte, NOMBRES[nombre]!, 28, o.nombreY, sale * (1 - entre(t, o.turno - 0.3, o.turno - 0.15)));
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
  // Página blanca en los dos temas; en el claro, un gris muy suave para que se
  // vean sus ceros y unos sobre el cajón blanco.
  const PAGINA = claro ? "#e3eaf2" : "#ffffff";
  const ORO = claro ? "#d98a00" : "#f59e0b";
  const TINTA = "#1e293b";
  const SUAVE = claro ? "#8fa0b5" : "#94a3b8";
  const TARJETA = claro ? "#ffffff" : "#d5dee9";
  const LISTO = "#16a34a";
  const baja = 23 * entre(s, 8, 9);
  const pulsa = s > 10.3;
  caja(c, PAGINA, x, y, w, 60);
  c.save();
  c.translate(x, y - baja);
  // portada
  caja(c, TINTA, 4, 12, 19, 3);
  caja(c, TINTA, 4, 17, 15, 3);
  caja(c, SUAVE, 4, 22, 18, 1);
  caja(c, SUAVE, 4, 24, 14, 1);
  caja(c, ORO, 4, 27, 12, 4, 1);
  caja(c, TINTA, 29, 10, 14, 21, 2);
  caja(c, PAGINA, 30, 11, 12, 19, 1);
  for (let i = 0; i < 4; i++)
    caja(c, ["#e8743b", "#3b82f6", "#22a559", "#d9534f"][i], 31 + (i % 2) * 6, 13 + (i >> 1) * 7, 4, 5);
  caja(c, ORO, 31, 27, 10, 2);
  // productos
  for (let i = 0; i < 3; i++) {
    const cx = 3 + i * 15;
    caja(c, TARJETA, cx, 35, 13, 21, 1);
    caja(c, ["#e8743b", "#7fbf5a", "#d9534f"][i], cx + 3, 37, 7, 8, i === 1 ? 3 : 1);
    caja(c, TINTA, cx + 2, 47, 9, 1);
    const elegido = i === 1 && pulsa;
    caja(c, elegido ? LISTO : ORO, cx + 2, 50, 9, 4, 1);
  }
  c.restore();
  // barra de arriba, siempre visible, con el carrito que se llena
  borrar(c, x, y, w, 7);
  caja(c, PAGINA, x, y, w, 7);
  caja(c, SUAVE, x, y + 6, w, 1);
  caja(c, ORO, x + 3, y + 2.5, 3, 3);
  caja(c, TINTA, x + 8, y + 3, 11, 1);
  caja(c, TINTA, x + w - 9, y + 2, 5, 3);
  if (pulsa) caja(c, LISTO, x + w - 6, y + 1, 4, 4, 2);
  // cursor
  const p = entre(s, 9.1, 10.1);
  const toca = s > 10.2 && s < 10.45 ? 1 : 0;
  const mx = x + mezcla(40, 26, p);
  const my = y + mezcla(33, 29, p) + toca;
  c.globalAlpha = entre(s, 8.8, 9.1);
  c.fillStyle = "#0b1b2e";
  c.beginPath();
  for (const [px, py] of [[0, 0], [0, 7], [2, 5.4], [5.4, 5.2]]) c.lineTo(mx + px, my + py);
  c.fill();
  c.globalAlpha = 1;
}

const tienda: Escena = {
  dura: 13.8,
  quieta: 8.8,
  dibujar(c, segundo, tonos) {
    // Los logos se toman 1,2 s más; lo que sigue está medido sin ellos.
    const s = segundo < 5.7 ? Math.min(segundo, 4.7) : segundo - 1.2;
    const abre = entre(s, 0, 0.7);
    const crece = entre(s, 5.7, 6.3);
    const w = mezcla(44, 50, crece);
    const h = mezcla(20, 38, crece) * abre;
    const x = (LADO - w) / 2;
    const y = 50 - h;
    marco(c, tonos.luz, x, y, w, h, 2);
    caja(c, tonos.luz, x - 3, 50, w + 6, 3, [0, 0, 2, 2]);
    borrar(c, 24, 50, 8, 1);

    if (s < 6.3) {
      caja(c, tonos.luz, x + 4, 45, (w - 8) * Math.min(1, Math.max(0, (segundo - 0.8) / 5)), 2);
      fundirLogos(c, segundo, tonos, PILA, {
        nombreY: 38, desde: 0.7, turno: 1.3, funde: 6, origen: [28, 42], grande: [28, 25], lado: 22, destino: [28, 38],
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
    const tira = MENSAJES.reduce(
      (n, m) => n + (m.mio ? Math.sin(Math.PI * Math.min(1, Math.max(0, (s - m.sale + 0.25) / 0.5))) : 0),
      0,
    );
    // El logo de Puppeteer: la cruz de una marioneta y la ventana que mueve. La
    // ventana se convierte después en el teléfono, colgado de los mismos hilos.
    const cambia = entre(s, 1.9, 2.7);
    const llega = entre(s, 0, 0.5);
    const mando = 9 - tira * 1.5 - 8 * (1 - llega);
    const telefono = mezcla(23, 20, cambia) - tira;
    const jade = tonos.claro ? "#1d8577" : "#4fd1bd";
    c.globalAlpha = llega;
    for (const lado of [-1, 1]) {
      const vaiven = Math.sin(s * 2.2 + lado) * 0.6;
      linea(c, tonos.luz, 1, 28 + lado * 11, mando + 4, 28 + lado * 12 + vaiven, 17, 28 + lado * 12, telefono + 1);
      linea(c, tonos.luz, 1, 28 + lado * 9, mando - 4, 28 + lado * 9, telefono + 1);
    }
    linea(c, jade, 4.5, 16, mando - 5, 40, mando + 5);
    linea(c, jade, 4.5, 16, mando + 5, 40, mando - 5);
    c.globalAlpha = 1;
    if (cambia < 1) {
      const vx = mezcla(8, 13, cambia);
      const vw = mezcla(40, 30, cambia);
      const vh = mezcla(24, 50, cambia);
      c.globalAlpha = llega;
      borrar(c, vx, telefono, vw, vh, 3);
      marco(c, jade, vx, telefono, vw, vh, 3);
      caja(c, jade, vx, telefono, vw, 5 * (1 - cambia), [3, 3, 0, 0]);
      for (let i = 0; i < 3; i++) borrar(c, vx + 3 + i * 3, telefono + 2, 2, 2 * (1 - cambia));
      texto(c, tonos.resalte, "PUPPETEER", 28, telefono + 12, llega * (1 - cambia * 2));
      c.globalAlpha = 1;
    }

    // teléfono
    const x = 13;
    const verde = tonos.claro ? "#128c4b" : "#2fe071";
    if (cambia === 1) {
      borrar(c, x, telefono, 30, 50, 4);
      marco(c, tonos.luz, x, telefono, 30, 50, 4);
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
          const my = Math.round(telefono + 8 + i * 7 + 3 * (1 - llega));
          c.globalAlpha = llega * (m.mio ? 1 : 0.75);
          caja(c, m.mio ? verde : tonos.luz, mx, my, m.ancho, 6, 1);
          borrar(c, mx + 2, my + 2, m.ancho - (m.mio ? 11 : 4), 1);
          c.globalAlpha = 1;
          if (!m.mio) return;
          // una marca al enviarse, dos al llegar y otro color al leerse
          c.fillStyle = s > m.sale + 1.1 ? "#ffffff" : "rgba(0,0,0,.45)";
          const marcas = s > m.sale + 0.7 ? ["...#.#", "#.#.#.", ".#.#.."] : ["...#..", "#.#...", ".#...."];
          marcas.forEach((renglon, f) =>
            [...renglon].forEach((punto, k) => {
              if (punto === "#") c.fillRect(mx + m.ancho - 8 + k, my + 1 + f, 1, 1);
            }),
          );
        });
      });
    }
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
  dura: 16.6,
  quieta: 12.7,
  dibujar(c, segundo, tonos) {
    // Los logos se toman 0,8 s más; lo que sigue está medido sin ellos.
    const s = segundo - 0.8;
    const negras = tonos.claro ? "#c05600" : "#ffb52e";
    if (s < 5)
      fundirLogos(c, segundo, tonos, EQUIPO, {
        nombreY: 50, desde: 0, turno: 1.3, funde: 4.1, origen: [28, 32], grande: [28, 31], lado: 31, destino: [28, 30],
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

const SERVIDORES = [
  ["node", 2],
  ["dotnet", 20],
  ["springboot", 38],
] as const;

const capas: Escena = {
  dura: 14.6,
  quieta: 13.4,
  dibujar(c, s, tonos) {
    // Datos que ya volvieron a la pantalla: cada uno levanta una barra.
    const VIAJE = 1.7;
    const pide = 7;
    const vuelta = Math.floor((s - pide) / VIAJE);
    const p = (s - pide) / VIAJE - vuelta;

    const ventana = entre(s, 1.2, 1.7);
    if (ventana) {
      c.globalAlpha = ventana;
      marco(c, tonos.luz, 5, 0, 46, 23, 2);
      caja(c, tonos.luz, 5, 0, 46, 4, [2, 2, 0, 0]);
      for (let i = 0; i < 3; i++) borrar(c, 7 + i * 3, 1, 2, 2, 1);
      c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        const alto = [8, 12, 10, 15][i] * entre(s, pide + (i + 0.95) * VIAJE, pide + (i + 1.2) * VIAJE);
        caja(c, "rgba(127,127,127,.35)", 27 + i * 5.5, 20, 4, 1);
        caja(c, i === 3 ? tonos.resalte : tonos.luz, 27 + i * 5.5, 21 - alto, 4, alto);
      }
    }

    // servidores, cables y base de datos; cada petición la atiende uno distinto
    const base = entre(s, 5.8, 6.4);
    const turno = Math.max(0, vuelta) % 3;
    SERVIDORES.forEach(([nombre, x], i) => {
      const listo = entre(s, 2.8 + i * 1.3, 3.1 + i * 1.3);
      if (!listo) return;
      const activo = vuelta >= 0 && vuelta < 4 && turno === i;
      c.globalAlpha = listo;
      marco(c, activo ? "#4ade80" : tonos.luz, x, 26, 16, 17, 2);
      logo(c, nombre, tonos, x + 8, 34.5, nombre === "dotnet" ? 14 : 13, listo);
      c.globalAlpha = 1;
      if (base) {
        caja(c, tonos.luz, x + 7.5, 23, 1, 3 * base);
        caja(c, tonos.luz, x + 7.5, 43, 1, 3 * base);
      }
    });
    if (base) {
      caja(c, tonos.luz, 9.5, 45, 37 * base, 1);
      const y = 47 + 6 * (1 - base);
      c.globalAlpha = base;
      caja(c, LOGOS.sql[tonos.claro ? "claro" : "oscuro"], 14, y, 28, 9, 3);
      borrar(c, 21, y + 1, 14, 7);
      texto(c, tonos.resalte, "SQL", 28, y + 2, base);
      c.globalAlpha = 1;
    }

    // la petición baja por su servidor y la respuesta sube
    if (vuelta >= 0 && vuelta < 4) {
      const y = mezcla(19, 45, suave(p / 0.45) - suave((p - 0.5) / 0.45));
      const x = SERVIDORES[turno][1] + 6;
      if (y < 25 || y > 41) {
        borrar(c, x - 1, y - 1, 6, 5);
        caja(c, p < 0.48 ? tonos.resalte : "#4ade80", x, y, 4, 3);
      }
    }

    // los logos entran grandes, con su nombre, y se encogen hasta su lugar
    const entra = (nombre: NombreLogo, desde: number, x: number, y: number, lado: number) => {
      const k = entre(s, desde, desde + 0.3);
      const cae = entre(s, desde + 1, desde + 1.3);
      if (!k || (cae === 1 && nombre !== "react")) return;
      const primero = nombre === "react";
      const tam = mezcla((primero ? 38 : 22) * k, lado, cae);
      const cx = mezcla(28, x, cae);
      const cy = mezcla(primero ? 26 : 37, y, cae);
      if (cae < 1) borrar(c, cx - tam / 2 - 1, cy - tam / 2 - 1, tam + 2, tam + 2, 3);
      logo(c, nombre, tonos, cx, cy, tam, k);
      if (cae < 0.5) borrar(c, 4, 49, 48, 7);
      texto(c, tonos.resalte, NOMBRES[nombre]!, 28, 50, k * (1 - cae * 2));
    };
    entra("react", 0, 16, 13.5, 16);
    SERVIDORES.forEach(([nombre, x], i) => entra(nombre, 1.8 + i * 1.3, x + 8, 34.5, 13));
  },
};

// ---------- La franja de tecnologías: un logo por cuadro ----------

export const LADO_LOGO = 22;

export function escenaLogo(nombre: NombreLogo, i: number): Escena {
  return {
    dura: 9,
    quieta: 1,
    tranquila: true,
    dibujar(c, s, tonos) {
      logo(c, nombre, tonos, LADO_LOGO / 2, LADO_LOGO / 2, 20);
      // de vez en cuando un brillo baja por el logo
      const y = (s - 2 - (i % 6) * 0.5) * 14 - 6;
      c.globalCompositeOperation = "source-atop";
      c.globalAlpha = 0.55;
      if (y < LADO_LOGO) caja(c, tonos.resalte, 0, y, LADO_LOGO, 4);
    },
  };
}

/** Mismo orden que las etapas de Experience.astro. */
export const ESCENAS: Escena[] = [tienda, mensajes, ajedrez, capas];
