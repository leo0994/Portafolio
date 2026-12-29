// Números muy tenues en los espacios libres de Experiencia. Nunca caen sobre un
// texto ni un dibujo, y no se desplazan: cada uno aparece y se apaga en su sitio.
// Además, una hilera de bits lleva la luz de la barra desde cada fecha encendida
// hasta su dibujo, cuando está al lado, para que texto y dibujo se lean como una sola cosa.

const CELDA = 22; // igual que la del fondo
const CUADRO = 1000 / 16;
const CUADRO_CELULAR = 250; // sin hileras basta con pocos cuadros
const PASO = 11; // separación de los bits de la hilera

type Lugar = { x: number; y: number };
type Bit = { lugar: Lugar; dato: string; edad: number; vida: number };

export function animarBitsSuaves(lienzo: HTMLCanvasElement, ocupado: NodeListOf<Element>) {
  const ctx = lienzo.getContext("2d")!;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let bits: Bit[] = [];
  let libres: Lugar[] = [];
  let tenue = "";
  let alLado = false;
  let visible = false;
  let reloj = 0;
  let antes = 0;

  // Toma un lugar libre y devuelve el que tenía, así no hay dos en el mismo sitio.
  function colocar(bit?: Bit): Bit {
    const [lugar] = libres.splice(Math.floor(Math.random() * libres.length), 1);
    if (bit) libres.push(bit.lugar);
    return Object.assign(bit ?? {}, {
      lugar,
      dato: Math.random() < 0.5 ? "0" : "1",
      edad: 0,
      vida: 4000 + Math.random() * 5000,
    });
  }

  function buscarLibres(ancho: number, alto: number) {
    const origen = lienzo.getBoundingClientRect();
    const cajas = [...ocupado].map((el) => el.getBoundingClientRect()).filter((r) => r.width);
    // El camino de la hilera también queda libre.
    if (alLado)
      for (const hito of document.querySelectorAll(".exp-hito")) {
        const { right } = hito.getBoundingClientRect();
        const { left, top } = hito.querySelector(".exp-fecha")!.getBoundingClientRect();
        const fin = hito.querySelector(".exp-dibujo")!.getBoundingClientRect().top;
        cajas.push(new DOMRect(left, top, right - left, fin - top));
      }
    libres = [];
    for (let y = 0; y + CELDA <= alto; y += CELDA)
      for (let x = 0; x + CELDA <= ancho; x += CELDA) {
        const izq = origen.left + x;
        const arriba = origen.top + y;
        const tapa = cajas.some(
          (r) => izq < r.right && izq + CELDA > r.left && arriba < r.bottom && arriba + CELDA > r.top,
        );
        if (!tapa) libres.push({ x, y });
      }
  }

  const hilera = Array.from({ length: 90 }, () => (Math.random() < 0.5 ? "0" : "1"));
  function pintarHileras(ahora: number) {
    const caja = lienzo.getBoundingClientRect();
    ctx.fillStyle = getComputedStyle(lienzo).getPropertyValue("--exp-luz");
    ctx.font = "600 11px ui-monospace, Consolas, Menlo, monospace";
    for (const hito of document.querySelectorAll(".exp-encendido")) {
      const fecha = hito.querySelector(".exp-fecha > span")!.getBoundingClientRect();
      const dibujo = hito.querySelector(".exp-dibujo")!.getBoundingClientRect();
      if (dibujo.bottom < 0 || fecha.top > innerHeight) continue;
      // Va derecha por el renglón de la fecha y baja al centro del dibujo.
      const x0 = fecha.right + PASO;
      const y0 = fecha.top + fecha.height / 2;
      const recto = Math.floor((dibujo.left + dibujo.width / 2 - x0) / PASO);
      const baja = Math.floor((dibujo.top - y0) / PASO) + 2;
      for (let i = 0; i <= recto + baja; i++) {
        const onda = (((ahora / 9 - i * PASO) % 230) + 230) % 230; // la luz avanza
        const cola = Math.exp(-onda / 42);
        if (cola > 0.9) hilera[i % 90] = Math.random() < 0.5 ? "0" : "1";
        ctx.globalAlpha = (0.12 + 0.6 * cola) * Math.min(1, (recto + baja - i + 1) / 3);
        ctx.fillText(
          hilera[i % 90],
          x0 - caja.left + Math.min(i, recto) * PASO,
          y0 - caja.top + Math.max(0, i - recto) * PASO,
        );
      }
    }
  }

  function pintar(ahora = performance.now()) {
    ctx.clearRect(0, 0, lienzo.clientWidth, lienzo.clientHeight);
    ctx.fillStyle = tenue;
    ctx.font = "600 13px ui-monospace, Consolas, Menlo, monospace";
    for (const bit of bits) {
      ctx.globalAlpha = Math.sin((Math.PI * bit.edad) / bit.vida);
      ctx.fillText(bit.dato, bit.lugar.x + CELDA / 2, bit.lugar.y + CELDA / 2);
    }
    if (alLado && !quieto.matches) pintarHileras(ahora);
  }

  function preparar() {
    const ancho = lienzo.clientWidth;
    const alto = lienzo.clientHeight;
    alLado = getComputedStyle(document.querySelector(".exp-hito")!).display === "grid";
    const densidad = alLado ? Math.min(devicePixelRatio || 1, 1.5) : 1;
    lienzo.width = ancho * densidad;
    lienzo.height = alto * densidad;
    ctx.scale(densidad, densidad);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    tenue = getComputedStyle(lienzo).color; // el tono está en el CSS
    buscarLibres(ancho, alto);
    bits = Array.from({ length: Math.floor(libres.length / 4) }, () => {
      const bit = colocar();
      bit.edad = Math.random() * bit.vida;
      return bit;
    });
    pintar();
  }

  function latir(ahora: number) {
    reloj = 0;
    if (!visible || quieto.matches) return;
    const paso = ahora - antes;
    if (paso >= (alLado ? CUADRO : CUADRO_CELULAR)) {
      antes = ahora;
      for (const bit of bits) {
        bit.edad += Math.min(paso, 400);
        if (bit.edad >= bit.vida) colocar(bit);
      }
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
  addEventListener("languageChanged", preparar);
  quieto.addEventListener("change", seguir);
}
