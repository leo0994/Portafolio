// Convierte las escenas de escenasBits.ts en ceros y unos: cada píxel de la escena
// es una casilla con un 0 o un 1 de su color. La escena empieza desde el principio
// cada vez que su etapa entra en pantalla, y cae de arriba hacia abajo.
import { LADO as LADO_ESCENA, type Escena, type Tonos } from "./escenasBits";

const CUADRO = 1000 / 20;
const CUADRO_CELULAR = 1000 / 14;

const ENTRA = 0.35; // parte del dibujo que debe verse para que empiece

export function crearDibujo(lienzo: HTMLCanvasElement, escena: Escena, LADO = LADO_ESCENA) {
  const total = LADO * LADO;
  const chico = document.createElement("canvas");
  chico.width = chico.height = LADO;
  const lapiz = chico.getContext("2d", { willReadFrequently: true })!;
  const colores = new Uint32Array(total); // el color de cada casilla, en orden ABGR
  const ctx = lienzo.getContext("2d")!;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const brillo = new Float32Array(total);
  const espera = new Float64Array(total);
  const bit = Uint8Array.from({ length: total }, () => (Math.random() < 0.5 ? 0 : 1));
  // Los números de fondo se deshacen hacia afuera, para que no se note un cuadro.
  const reposo = Float32Array.from({ length: total }, (_, i) => {
    const lejos = Math.hypot((i % LADO) - LADO / 2, ((i / LADO) | 0) - LADO / 2) / (LADO / 2);
    const queda = Math.max(0, 1 - lejos ** 2);
    return Math.random() < 0.45 * queda ? (0.05 + Math.random() * 0.08) * queda : 0;
  });

  let tonos: Tonos;
  let luz = 0;
  let empezada = false;
  let inicio = 0;
  let casilla = 0;
  // Los píxeles se escriben a mano en una sola imagen: es mucho más liviano que
  // dibujar miles de letras por cuadro. De cada letra se guarda qué píxeles pinta.
  let imagen: ImageData;
  let pixeles: Uint32Array;
  let letras: { sitio: Uint32Array; tinta: Uint8Array }[] = [];
  let reloj = 0;
  let ultimo = 0;
  let puntero: [number, number] | null = null;

  function preparar() {
    const densidad = Math.min(devicePixelRatio || 1, 2);
    casilla = Math.round((lienzo.clientWidth * densidad) / LADO);
    if (!casilla) return;
    lienzo.width = lienzo.height = casilla * LADO;
    const estilo = getComputedStyle(lienzo);
    tonos = {
      claro: document.documentElement.dataset.theme === "light",
      luz: estilo.getPropertyValue("--exp-luz").trim(),
      resalte: estilo.color,
    };
    lapiz.globalAlpha = 1;
    lapiz.fillStyle = tonos.luz;
    lapiz.fillRect(0, 0, 1, 1);
    const [rojo, verde, azul] = lapiz.getImageData(0, 0, 1, 1).data;
    luz = (azul << 16) | (verde << 8) | rojo;
    imagen = ctx.createImageData(lienzo.width, lienzo.height);
    pixeles = new Uint32Array(imagen.data.buffer);
    letras = ["0", "1"].map((letra) => {
      const sello = document.createElement("canvas");
      sello.width = sello.height = casilla;
      const s = sello.getContext("2d")!;
      s.font = `700 ${casilla * 1.25}px ui-monospace, Consolas, monospace`;
      s.textAlign = "center";
      s.textBaseline = "middle";
      s.fillText(letra, casilla / 2, casilla * 0.54);
      const { data } = s.getImageData(0, 0, casilla, casilla);
      const pinta = Array.from({ length: casilla ** 2 }, (_, i) => i).filter((i) => data[i * 4 + 3] > 12);
      return {
        sitio: Uint32Array.from(pinta, (i) => ((i / casilla) | 0) * lienzo.width + (i % casilla)),
        tinta: Uint8Array.from(pinta, (i) => data[i * 4 + 3]),
      };
    });
    pintar(performance.now(), quieto.matches);
  }

  function pintar(ahora: number, deUna = false) {
    if (!casilla || !empezada) return;
    const segundo = quieto.matches
      ? escena.quieta
      : (Math.max(0, ahora - inicio) / 1000) % escena.dura;
    lapiz.globalAlpha = 1;
    lapiz.clearRect(0, 0, LADO, LADO);
    lapiz.save();
    escena.dibujar(lapiz, segundo, tonos);
    lapiz.restore();
    const datos = lapiz.getImageData(0, 0, LADO, LADO).data;

    pixeles.fill(0);
    for (let i = 0; i < total; i++) {
      const x = i % LADO;
      const y = (i / LADO) | 0;
      if (espera[i] && (deUna || ahora >= espera[i])) {
        espera[i] = 0;
        if (!deUna) brillo[i] = Math.max(brillo[i], 0.5); // la gota que pasa
        bit[i] ^= 1;
      }
      const alfa = espera[i] ? 0 : datos[i * 4 + 3] / 255;
      const meta = espera[i] ? 0 : Math.max(alfa, reposo[i]);
      if (Math.abs(meta - brillo[i]) > 0.3 && Math.random() < 0.4) bit[i] ^= 1;
      brillo[i] += (meta - brillo[i]) * (deUna ? 1 : 0.45);
      // Al apagarse conserva su color; en reposo vuelve al de la barra.
      const propio = alfa > 0.05;
      if (propio) colores[i] = (datos[i * 4 + 2] << 16) | (datos[i * 4 + 1] << 8) | datos[i * 4];
      else if (brillo[i] < 0.15) colores[i] = luz;

      let fuerza = brillo[i];
      if (puntero) {
        const cerca = 1 - Math.hypot(x - puntero[0], y - puntero[1]) / 6;
        if (cerca > 0) {
          fuerza = Math.max(fuerza, cerca * 0.7);
          if (Math.random() < 0.25) bit[i] ^= 1;
        }
      }
      if (fuerza < 0.03) continue;
      const esquina = (y * lienzo.width + x) * casilla;
      // Lo que brilla lleva además un relleno de su color, para que se reconozca.
      const relleno = 0.72 * Math.min(1, fuerza) ** 2;
      if (relleno > 0.03) {
        const tono = ((relleno * 255) << 24) | colores[i];
        for (let fila = 0; fila < casilla; fila++) {
          const desde = esquina + fila * lienzo.width;
          pixeles.fill(tono, desde, desde + casilla);
        }
      }
      const { sitio, tinta } = letras[bit[i]];
      for (let n = 0; n < sitio.length; n++)
        pixeles[esquina + sitio[n]] =
          ((relleno * 255 + (1 - relleno) * tinta[n] * Math.min(1, fuerza)) << 24) | colores[i];
    }
    ctx.putImageData(imagen, 0, 0);
    // Unos pocos bits sueltos cambian, para que el dibujo respire.
    if (!deUna) for (let n = 0; n < 8; n++) bit[(Math.random() * total) | 0] ^= 1;
  }

  function latir(ahora: number) {
    reloj = 0;
    if (!empezada || quieto.matches) return;
    const normal = innerWidth < 700 ? CUADRO_CELULAR : CUADRO;
    const cuadro = escena.tranquila ? (ahora - inicio < 1200 ? 100 : 200) : normal;
    if (ahora - ultimo >= cuadro - 4) {
      ultimo = ahora;
      pintar(ahora);
    }
    reloj = requestAnimationFrame(latir);
  }

  function seguir() {
    if (!reloj && empezada && !quieto.matches) reloj = requestAnimationFrame(latir);
  }

  function empezar() {
    const ahora = performance.now();
    empezada = true;
    inicio = ahora + 350;
    ultimo = ahora - Math.random() * 100; // para que varios dibujos no pinten a la vez
    brillo.fill(0);
    for (let i = 0; i < total; i++)
      espera[i] = ahora + ((i / LADO) | 0) * 9 + Math.random() * 240;
    if (quieto.matches) pintar(ahora, true);
    seguir();
  }

  new ResizeObserver(preparar).observe(lienzo);
  new IntersectionObserver(
    (entradas) => {
      const { intersectionRatio: parte, isIntersecting } = entradas[entradas.length - 1];
      if (!isIntersecting) {
        empezada = false; // al volver, empieza de nuevo
        ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      } else if (parte >= ENTRA && !empezada) empezar();
    },
    { threshold: [0, ENTRA] },
  ).observe(lienzo);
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
}
