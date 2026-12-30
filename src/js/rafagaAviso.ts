// Ráfaga de ceros y unos del aviso de datos: llegan de todos lados, se juntan
// sobre el renglón y estallan. En el estallido aparece el texto (con CSS, en
// Contacto.astro: si esto falla, el texto sale igual).
const JUNTAR = 620; // debe coincidir con la espera de "aviso-pum" en el CSS
const ESTALLAR = 520;
const BORDE = 36; // espacio extra para que los números salgan del recuadro

export function rafagaAviso(caja: HTMLElement) {
  const texto = caja.querySelector("p");
  if (!texto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // El recuadro apenas se está abriendo: se usa el alto que tendrá.
  const ancho = caja.clientWidth;
  const alto = texto.scrollHeight;
  if (!ancho || !alto) return;

  const lienzo = document.createElement("canvas");
  const pincel = lienzo.getContext("2d");
  if (!pincel) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = ancho + BORDE * 2;
  const h = alto + BORDE * 2;
  lienzo.width = w * dpr;
  lienzo.height = h * dpr;
  lienzo.className = "permiso__rafaga";
  lienzo.setAttribute("aria-hidden", "true");
  lienzo.style.cssText = `left:${-BORDE}px;top:${-BORDE}px;width:${w}px;height:${h}px`;
  caja.append(lienzo);

  pincel.scale(dpr, dpr);
  pincel.fillStyle = getComputedStyle(caja).getPropertyValue("--accent-primary");
  pincel.textAlign = "center";
  pincel.textBaseline = "middle";

  const cx = w / 2;
  const cy = h / 2;
  const cantidad = Math.min(240, Math.round((ancho * alto) / 190));
  const numeros = Array.from({ length: cantidad }, () => {
    const x = BORDE + Math.random() * ancho;
    const y = BORDE + Math.random() * alto;
    const giro = Math.random() * Math.PI * 2;
    const lejos = 60 + Math.random() * 140;
    const fuerza = 30 + Math.random() * 90;
    const angulo = Math.atan2((y - cy) * 3, x - cx);
    return {
      x,
      y,
      x0: x + Math.cos(giro) * lejos,
      y0: y + Math.sin(giro) * lejos,
      vx: Math.cos(angulo) * fuerza,
      vy: Math.sin(angulo) * fuerza,
      espera: Math.random() * 0.45,
      letra: `700 ${11 + Math.round(Math.random() * 6)}px ui-monospace, Consolas, monospace`,
      signo: Math.random() < 0.5 ? "0" : "1",
    };
  });

  const inicio = performance.now();
  function pintar(ahora: number) {
    const ms = ahora - inicio;
    if (ms >= JUNTAR + ESTALLAR || !lienzo.isConnected) return lienzo.remove();
    pincel!.clearRect(0, 0, w, h);
    const fuera = Math.max(0, (ms - JUNTAR) / ESTALLAR);
    const salida = 1 - (1 - fuera) ** 3;
    for (const n of numeros) {
      const t = Math.min(1, Math.max(0, (ms / JUNTAR - n.espera) / (1 - n.espera)));
      const llegada = 1 - (1 - t) ** 3;
      if (Math.random() < 0.12) n.signo = n.signo === "0" ? "1" : "0";
      pincel!.globalAlpha = fuera ? (1 - fuera) ** 1.5 : Math.min(1, t * 1.6);
      pincel!.font = n.letra;
      pincel!.fillText(
        n.signo,
        n.x0 + (n.x - n.x0) * llegada + n.vx * salida,
        n.y0 + (n.y - n.y0) * llegada + n.vy * salida,
      );
    }
    requestAnimationFrame(pintar);
  }
  requestAnimationFrame(pintar);
}
