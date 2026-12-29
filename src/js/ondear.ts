// Hace ondear una bandera en un canvas. La dibuja columna por columna con los
// píxeles reales de la pantalla, así los bordes salen suaves y nítidos.
type Origen = {
  imagen: CanvasImageSource;
  x: number;
  ancho: number;
  alto: number;
};

const MARGEN = 2; // píxeles libres arriba y abajo para que la tela suba y baje
const quieto = matchMedia("(prefers-reduced-motion: reduce)");

// `origen` devuelve la bandera que toca dibujar, o null si todavía no hay.
export function ondear(
  canvas: HTMLCanvasElement,
  ancho: number,
  alto: number,
  origen: () => Origen | null,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  canvas.style.width = `${ancho}px`;
  canvas.style.height = `${alto + MARGEN * 2}px`;

  const dibujar = (tiempo: number) => {
    const escala = Math.max(devicePixelRatio || 1, 2);
    const w = Math.round(ancho * escala);
    const h = Math.round((alto + MARGEN * 2) * escala);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const o = origen();
    if (!o) return;
    ctx.imageSmoothingQuality = "high";
    const paso = o.ancho / w;
    for (let x = 0; x < w; x++) {
      const avance = x / w;
      const fase = avance * 5.5 - tiempo / 290;
      const ola = quieto.matches ? 0 : Math.sin(fase);
      // El lado del asta se mueve menos que la punta.
      const y = (MARGEN + ola * (0.5 + avance)) * escala;
      ctx.drawImage(o.imagen, o.x + x * paso, 0, paso, o.alto, x, y, 1, alto * escala);
      if (quieto.matches) continue;
      const luz = Math.cos(fase) * 0.2;
      ctx.fillStyle = luz > 0 ? `rgb(0 0 0 / ${luz})` : `rgb(255 255 255 / ${-luz})`;
      ctx.fillRect(x, y, 1, alto * escala);
    }
  };

  let cuadro = 0;
  let visible = false;
  const animar = (tiempo: number) => {
    dibujar(tiempo);
    cuadro = visible && !quieto.matches ? requestAnimationFrame(animar) : 0;
  };
  const pedir = () => {
    if (!cuadro) cuadro = requestAnimationFrame(animar);
  };
  // Fuera de la pantalla no gasta batería.
  new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    if (visible) pedir();
  }).observe(canvas);
  quieto.addEventListener("change", pedir);
  return pedir;
}

// Bandera de Costa Rica, dibujada a buen tamaño: 5 franjas de 1, 1, 2, 1 y 1.
export function banderaCostaRica(): Origen {
  const imagen = document.createElement("canvas");
  imagen.width = 200;
  imagen.height = 120;
  const ctx = imagen.getContext("2d")!;
  const franjas: [string, number, number][] = [
    ["#002b7f", 0, 120],
    ["#fff", 20, 80],
    ["#ce1126", 40, 40],
  ];
  for (const [color, y, alto] of franjas) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, 200, alto);
  }
  return { imagen, x: 0, ancho: 200, alto: 120 };
}

// Bandera del país elegido en el campo de teléfono. Usa la misma imagen que
// intl-tel-input y sigue al país cuando cambia.
export function ondearTelefono(bandera: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  bandera.append(canvas);

  const imagen = new Image();
  let indice: number | null = null;
  const total = () =>
    Number(getComputedStyle(bandera).getPropertyValue("--iti-flag-count"));

  const { width, height } = getComputedStyle(bandera);
  const pedir = ondear(canvas, parseFloat(width), parseFloat(height), () => {
    if (indice === null || !imagen.naturalWidth) return null;
    const ancho = imagen.naturalWidth / total();
    return { imagen, x: indice * ancho, ancho, alto: imagen.naturalHeight };
  });

  const actualizar = () => {
    // intl-tel-input vacía la bandera cada vez que cambia el país.
    if (canvas.parentNode !== bandera) bandera.append(canvas);
    const estilo = getComputedStyle(bandera);
    const offset = estilo.getPropertyValue("--iti-flag-offset").trim();
    indice = offset === "" ? null : -Number(offset);
    // La última es la imagen de doble resolución.
    const url = [...estilo.backgroundImage.matchAll(/url\("([^"]+)"\)/g)].at(-1)?.[1];
    if (url && imagen.src !== url) imagen.src = url;
    // Si no hay país o la imagen falla, queda la bandera normal.
    canvas.hidden = indice === null || !imagen.naturalWidth;
    pedir();
  };
  imagen.onload = actualizar;
  new MutationObserver(actualizar).observe(bandera, {
    attributeFilter: ["class"],
  });
  actualizar();
}
