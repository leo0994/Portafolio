// Números muy tenues en los espacios libres de Experiencia. Nunca caen sobre un
// texto ni un dibujo, y no se desplazan: cada uno aparece y se apaga en su sitio.
// Además, una hilera de bits lleva la luz de la barra desde la fecha encendida
// hasta el dibujo grande, para que texto y dibujo se lean como una sola cosa.

const CELDA = 22; // igual que la del fondo
const CUADRO = 1000 / 16;
const PASO = 11; // separación de los bits de la hilera

type Lugar = { x: number; y: number };
type Bit = { lugar: Lugar; dato: string; edad: number; vida: number };

export function animarBitsSuaves(lienzo: HTMLCanvasElement, ocupado: NodeListOf<Element>, dibujo: Element) {
  const ctx = lienzo.getContext("2d")!;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let bits: Bit[] = [];
  let libres: Lugar[] = [];
  let tenue = "";
  let cuadro = CUADRO;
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
  function pintarHilera(ahora: number) {
    const fecha = [...document.querySelectorAll(".exp-encendido .exp-fecha > span")].pop();
    const meta = dibujo.getBoundingClientRect();
    if (!fecha || !meta.width) return;
    const caja = lienzo.getBoundingClientRect();
    const desde = fecha.getBoundingClientRect();
    const y = desde.top + desde.height / 2;
    // Se apaga cuando la fecha ya no está a la altura del dibujo.
    const altura = Math.min(1, (y - meta.top) / 50, (meta.bottom - y) / 50);
    if (altura <= 0) return;
    const inicio = desde.right + PASO;
    const largo = meta.left + meta.width * 0.12 - inicio;
    ctx.fillStyle = getComputedStyle(lienzo).getPropertyValue("--exp-luz");
    ctx.font = "600 11px ui-monospace, Consolas, Menlo, monospace";
    for (let i = 0; i * PASO < largo; i++) {
      const x = i * PASO;
      const onda = ((ahora / 9 - x) % 170 + 170) % 170; // la luz avanza hacia el dibujo
      const cola = Math.exp(-onda / 38);
      if (cola > 0.9) hilera[i % 90] = Math.random() < 0.5 ? "0" : "1";
      ctx.globalAlpha = altura * (0.12 + 0.6 * cola) * Math.min(1, (largo - x) / 60);
      ctx.fillText(hilera[i % 90], inicio - caja.left + x, y - caja.top);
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
    if (!quieto.matches) pintarHilera(ahora);
  }

  function preparar() {
    const ancho = lienzo.clientWidth;
    const alto = lienzo.clientHeight;
    // Sin el dibujo grande (celular) no hay hilera: basta con pocos cuadros.
    cuadro = dibujo.clientWidth ? CUADRO : 250;
    const densidad = dibujo.clientWidth ? Math.min(devicePixelRatio || 1, 1.5) : 1;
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
    if (paso >= cuadro) {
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
