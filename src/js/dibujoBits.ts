// Dibujos de Experiencia hechos con ceros y unos. Cada figura se pinta en un
// lienzo diminuto (un píxel por casilla) y cada casilla lo copia con un 0 o un 1,
// así una figura se transforma en la otra. Rojo = trazo; verde = lo que resalta.

const LADO = 40; // casillas por lado
const CUADRO = 1000 / 18;
const TRAZO = "#f00";
const RESALTE = "#0f0";
const VACIO = "#000";

type Lapiz = CanvasRenderingContext2D;
type Figura = (c: Lapiz, t: number) => void;

const suave = (x: number) => {
  const p = Math.min(1, Math.max(0, x));
  return p * p * (3 - 2 * p);
};

function caja(
  c: Lapiz,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[] = 0,
) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function marco(c: Lapiz, x: number, y: number, w: number, h: number, r = 0) {
  caja(c, TRAZO, x, y, w, h, r);
  caja(c, VACIO, x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1));
}

// La tienda: un pedido sale por la puerta.
const tienda: Figura = (c, t) => {
  caja(c, TRAZO, 5, 5, 30, 2);
  for (let i = 0; i < 5; i++) {
    c.globalAlpha = i % 2 ? 0.45 : 1;
    caja(c, TRAZO, 5 + i * 6, 7, 6, 9, [0, 0, 3, 3]);
  }
  c.globalAlpha = 1;
  caja(c, TRAZO, 6, 16, 1, 18);
  caja(c, TRAZO, 33, 16, 1, 18);
  marco(c, 9, 20, 9, 8);
  caja(c, TRAZO, 13, 21, 1, 6);
  marco(c, 21, 20, 10, 14);
  caja(c, TRAZO, 2, 34, 36, 1);
  const p = (t % 5200) / 5200;
  const x = 23 + 9 * suave((p - 0.25) / 0.45);
  c.globalAlpha = suave(p / 0.15) * (1 - suave((p - 0.72) / 0.12));
  caja(c, VACIO, x - 1, 27, 8, 7);
  caja(c, RESALTE, x, 28, 6, 6);
  caja(c, VACIO, x + 2.5, 28, 1, 2);
  c.globalAlpha = 1;
};

// La mensajería: entra un mensaje, sale la respuesta y llega el doble check.
const mensajes: Figura = (c, t) => {
  const p = (t % 6000) / 6000;
  const escribe = p < 0.35;
  marco(c, 3, 5, 24, 12, 3);
  c.fillStyle = TRAZO;
  c.beginPath();
  c.moveTo(5, 16);
  c.lineTo(5, 21);
  c.lineTo(11, 16);
  c.fill();
  for (let i = 0; i < 3; i++) {
    const salto = escribe ? Math.max(0, Math.sin(t / 260 - i * 0.9)) * 2 : 0;
    caja(c, escribe ? RESALTE : TRAZO, 8 + i * 5, 10 - salto, 3, 3, 1);
  }
  const sale = suave((p - 0.32) / 0.1);
  if (!sale) return;
  c.globalAlpha = sale * (1 - suave((p - 0.95) / 0.05));
  const y = 22 + 3 * (1 - sale);
  caja(c, TRAZO, 11, y, 26, 12, 3);
  c.beginPath();
  c.moveTo(35, y + 11);
  c.lineTo(35, y + 16);
  c.lineTo(29, y + 11);
  c.fill();
  caja(c, VACIO, 14, y + 3, 14, 1.5);
  caja(c, VACIO, 14, y + 7, 6, 1.5);
  [0.5, 0.6].forEach((desde, i) => {
    if (p < desde) return;
    const x = 22 + i * 5;
    c.strokeStyle = VACIO;
    c.lineWidth = 3.4;
    for (let vuelta = 0; vuelta < 2; vuelta++) {
      c.beginPath();
      c.moveTo(x, y + 7.5);
      c.lineTo(x + 2, y + 9.5);
      c.lineTo(x + 6, y + 4.5);
      c.stroke();
      c.strokeStyle = RESALTE;
      c.lineWidth = 1.6;
    }
  });
  c.globalAlpha = 1;
};

// El ajedrez: el caballo salta de una casilla a otra.
const CABALLO = [
  [9, 0], [11, 4], [16, 5], [20, 9], [22, 15], [22, 23], [6, 23], [7, 19], [12, 15],
  [12, 12], [8, 13], [5, 16], [2, 15], [1, 12], [5, 7], [7, 4],
];
const ajedrez: Figura = (c, t) => {
  const p = (t % 5600) / 5600;
  const ida = suave((p - 0.2) / 0.14) - suave((p - 0.7) / 0.14);
  const x = 4 + 10 * ida;
  const y = 2 - 2 * Math.sin(Math.PI * ida);
  const pisada = p > 0.27 && p < 0.77 ? 2 : 1;
  for (let fila = 0; fila < 2; fila++)
    for (let i = 0; i < 4; i++) {
      const activa = fila === 0 && i === pisada;
      if (!activa && (i + fila) % 2) continue;
      c.globalAlpha = activa ? 1 : 0.5;
      caja(c, activa ? RESALTE : TRAZO, i * 10, 30 + fila * 4, 10, 4);
    }
  c.globalAlpha = 1;
  c.fillStyle = TRAZO;
  c.beginPath();
  CABALLO.forEach(([px, py]) => c.lineTo(x + px, y + py));
  c.fill();
  caja(c, TRAZO, x + 4, y + 24, 20, 3, 1);
  caja(c, VACIO, x + 7.5, y + 7, 2, 2);
};

// De la pantalla al servidor y a la base de datos, ida y vuelta.
const CODIGO = [
  [16, 7.5, 13, 10.5, 16, 13.5],
  [24, 7.5, 27, 10.5, 24, 13.5],
  [21.5, 7, 18.5, 14],
];
const capas: Figura = (c, t) => {
  marco(c, 6, 1, 28, 15, 2);
  caja(c, TRAZO, 6, 1, 28, 4, 2);
  for (let i = 0; i < 3; i++) caja(c, VACIO, 8 + i * 3, 2, 1.5, 1.5);
  c.strokeStyle = TRAZO;
  c.lineWidth = 1.3;
  for (const puntos of CODIGO) {
    c.beginPath();
    for (let i = 0; i < puntos.length; i += 2) c.lineTo(puntos[i], puntos[i + 1]);
    c.stroke();
  }
  marco(c, 9, 20, 22, 6, 1);
  caja(c, TRAZO, 12, 22.5, 9, 1);
  caja(c, TRAZO, 11, 32, 18, 5);
  for (const y of [32, 37]) {
    c.beginPath();
    c.ellipse(20, y, 9, 2, 0, 0, 7);
    c.fill();
  }
  caja(c, VACIO, 11, 34.5, 18, 0.8);
  caja(c, TRAZO, 19.5, 16, 1, 4);
  caja(c, TRAZO, 19.5, 26, 1, 4);
  const p = (t % 4800) / 4800;
  const y = 14 + 17 * (suave(p / 0.4) - suave((p - 0.5) / 0.4));
  caja(c, VACIO, 17, y - 1, 6, 5);
  caja(c, RESALTE, 18, y, 4, 3);
};

// Mismo orden que las etapas de Experience.astro.
const FIGURAS: Figura[] = [tienda, mensajes, ajedrez, capas];

export function crearDibujo(lienzo: HTMLCanvasElement) {
  const total = LADO * LADO;
  const chico = document.createElement("canvas");
  chico.width = chico.height = LADO;
  const lapiz = chico.getContext("2d", { willReadFrequently: true })!;
  const ctx = lienzo.getContext("2d")!;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const brillo = new Float32Array(total);
  const resalte = new Float32Array(total);
  const espera = new Float64Array(total);
  const bit = Uint8Array.from({ length: total }, () => (Math.random() < 0.5 ? 0 : 1));
  const reposo = Float32Array.from({ length: total }, () =>
    Math.random() < 0.4 ? 0.05 + Math.random() * 0.09 : 0,
  );

  let actual = -1;
  let inicio = 0;
  let vieja = new Uint8ClampedArray(total * 4);
  let nueva = vieja;
  let casilla = 0;
  let letras: HTMLCanvasElement[] = [];
  let visible = false;
  let reloj = 0;
  let ultimo = 0;
  let puntero: [number, number] | null = null;

  function preparar() {
    const densidad = Math.min(devicePixelRatio || 1, 2);
    casilla = Math.round((lienzo.clientWidth * densidad) / LADO);
    if (!casilla) return;
    lienzo.width = lienzo.height = casilla * LADO;
    const estilo = getComputedStyle(lienzo);
    letras = [
      estilo.getPropertyValue("--exp-luz"),
      estilo.getPropertyValue("--exp-resalte"),
    ].flatMap((color) =>
      ["0", "1"].map((letra) => {
        const sello = document.createElement("canvas");
        sello.width = sello.height = casilla;
        const s = sello.getContext("2d")!;
        s.font = `700 ${casilla * 1.22}px ui-monospace, Consolas, monospace`;
        s.textAlign = "center";
        s.textBaseline = "middle";
        s.fillStyle = color;
        s.fillText(letra, casilla / 2, casilla * 0.54);
        return sello;
      }),
    );
    pintar(performance.now(), quieto.matches);
  }

  function pintar(ahora: number, deUna = false) {
    if (!casilla || actual < 0) return;
    lapiz.globalAlpha = 1;
    lapiz.fillStyle = VACIO;
    lapiz.fillRect(0, 0, LADO, LADO);
    // Quieto se muestra un momento en que la figura está completa.
    FIGURAS[actual](lapiz, quieto.matches ? 4000 : Math.max(0, ahora - inicio));
    nueva = lapiz.getImageData(0, 0, LADO, LADO).data;

    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    for (let i = 0; i < total; i++) {
      const x = i % LADO;
      const y = (i / LADO) | 0;
      if (espera[i] && (deUna || ahora >= espera[i])) {
        espera[i] = 0;
        if (!deUna) brillo[i] = Math.max(brillo[i], 0.55); // la gota que pasa
        bit[i] ^= 1;
      }
      const datos = espera[i] ? vieja : nueva;
      const verde = datos[i * 4 + 1] / 255;
      const meta = Math.max(datos[i * 4] / 255, verde, reposo[i]);
      const paso = deUna ? 1 : 0.32;
      if (Math.abs(meta - brillo[i]) > 0.3 && Math.random() < 0.4) bit[i] ^= 1;
      brillo[i] += (meta - brillo[i]) * paso;
      resalte[i] += (verde - resalte[i]) * paso;
      let alfa = brillo[i];
      if (puntero) {
        const cerca = 1 - Math.hypot(x - puntero[0], y - puntero[1]) / 5;
        if (cerca > 0) {
          alfa = Math.max(alfa, cerca * 0.8);
          if (Math.random() < 0.25) bit[i] ^= 1;
        }
      }
      if (alfa < 0.03) continue;
      ctx.globalAlpha = Math.min(1, alfa);
      ctx.drawImage(letras[(resalte[i] > 0.5 ? 2 : 0) + bit[i]], x * casilla, y * casilla);
    }
    // Unos pocos bits sueltos cambian, para que el dibujo respire.
    if (!deUna) for (let n = 0; n < 5; n++) bit[(Math.random() * total) | 0] ^= 1;
  }

  function latir(ahora: number) {
    reloj = 0;
    if (!visible || quieto.matches) return;
    if (ahora - ultimo >= CUADRO - 4) {
      ultimo = ahora;
      pintar(ahora);
    }
    reloj = requestAnimationFrame(latir);
  }

  function seguir() {
    if (!reloj && visible && !quieto.matches) reloj = requestAnimationFrame(latir);
  }

  new ResizeObserver(preparar).observe(lienzo);
  new IntersectionObserver((entradas) => {
    visible = entradas[entradas.length - 1].isIntersecting;
    seguir();
  }).observe(lienzo);
  addEventListener("themechange", preparar);
  quieto.addEventListener("change", () => {
    pintar(performance.now(), true);
    seguir();
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const escala = LADO / lienzo.clientWidth;
    puntero = [e.offsetX * escala, e.offsetY * escala];
  });
  lienzo.addEventListener("pointerleave", () => (puntero = null));

  return {
    mostrar(figura: number) {
      if (figura === actual) return;
      const ahora = performance.now();
      vieja = nueva;
      actual = figura;
      inicio = ahora + 700;
      // La figura nueva cae de arriba hacia abajo, casilla por casilla.
      for (let i = 0; i < total; i++)
        espera[i] = ahora + ((i / LADO) | 0) * 13 + Math.random() * 280;
      if (quieto.matches) pintar(ahora, true);
    },
  };
}
