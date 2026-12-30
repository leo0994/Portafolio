// El logo recorre una fila de ceros y unos: va y viene mientras algo carga, y
// marca el tiempo de lectura en la tarjeta de gracias.

const CUANTOS = 17;
const VIAJE = 1900; // ms de un lado al otro
const unBit = () => (Math.random() < 0.5 ? "0" : "1");

const ponerLogo = (logo: string, lado: number) => {
  const estrella = new Image(lado, lado);
  estrella.src = logo;
  estrella.alt = "";
  return estrella;
};

export function crearFila(fila: HTMLElement, logo: string) {
  const bits = Array.from({ length: CUANTOS }, () => {
    const bit = document.createElement("i");
    bit.textContent = unBit();
    return bit;
  });
  const estrella = ponerLogo(logo, 24);
  fila.append(...bits, estrella);
  let reloj = 0;
  let ancho = 0;

  // Los números cambian y se encienden cuando el logo les pasa por encima.
  const pintar = (lugar: number, giro: number, porLeer: boolean) => {
    estrella.style.transform = `translate(${lugar * ancho}px, -50%) translateX(-50%) rotate(${giro}deg)`;
    bits.forEach((bit, i) => {
      const lejos = (i + 0.5) / CUANTOS - lugar;
      const luz = Math.max(0, 1 - Math.abs(lejos) * 5);
      const base = porLeer && lejos > 0 ? 0.75 : 0.25;
      bit.style.opacity = String(Math.max(base, luz));
      bit.style.transform = `translateY(${-5 * luz}px)`;
      if (luz > 0.5 && Math.random() < 0.12) bit.textContent = unBit();
    });
  };

  const mover = (cuadro: (t: number) => void) => {
    cancelAnimationFrame(reloj);
    fila.classList.add("activa");
    ancho = fila.clientWidth;
    const inicio = performance.now();
    const seguir = (ahora: number) => {
      cuadro(Math.max(0, ahora - inicio));
      reloj = requestAnimationFrame(seguir);
    };
    reloj = requestAnimationFrame(seguir);
  };

  return {
    /** Va y viene hasta que se llame a parar(). */
    cargar() {
      if (reloj) return;
      mover((t) => {
        const lugar = (1 - Math.cos((t / VIAJE) * Math.PI)) / 2;
        pintar(lugar, lugar * 720, false);
      });
    },
    /** Avanza con una cuenta atrás; en pausa, el logo sigue girando. */
    contar(cuenta: Animation) {
      mover((t) => {
        const lugar = Number(cuenta.effect?.getComputedTiming().progress ?? 0);
        pintar(lugar, t / 6, true);
      });
    },
    parar() {
      cancelAnimationFrame(reloj);
      reloj = 0;
      fila.classList.remove("activa");
    },
  };
}

/** El gesto del clic: el logo se estampa y suelta ceros y unos alrededor. */
export function estampar({ x, y }: { x: number; y: number }, logo: string) {
  const capa = document.createElement("div");
  capa.className = "estampa";
  capa.setAttribute("aria-hidden", "true");
  capa.style.left = `${x}px`;
  capa.style.top = `${y}px`;
  const estrella = ponerLogo(logo, 72);
  const onda = document.createElement("span");
  capa.append(onda, estrella);
  document.body.append(capa);

  const centro = "translate(-50%, -50%)";
  const salida = "cubic-bezier(0.16, 1, 0.3, 1)";
  onda.animate(
    [
      { transform: `${centro} scale(0.2)`, opacity: 0.9 },
      { transform: `${centro} scale(1)`, opacity: 0 },
    ],
    { duration: 800, easing: salida, fill: "both" },
  );
  estrella.animate(
    [
      { transform: `${centro} scale(0.2) rotate(-200deg)`, opacity: 0 },
      { transform: `${centro} scale(1) rotate(0deg)`, opacity: 1, offset: 0.35 },
      { transform: `${centro} scale(1.5) rotate(120deg)`, opacity: 0 },
    ],
    { duration: 750, easing: "ease-out", fill: "both" },
  );
  for (let i = 0; i < 16; i++) {
    const bit = document.createElement("i");
    bit.textContent = unBit();
    capa.append(bit);
    const angulo = ((i + Math.random() * 0.6) / 16) * Math.PI * 2;
    const lejos = 60 + Math.random() * 60;
    const a = `${Math.cos(angulo) * lejos}px, ${Math.sin(angulo) * lejos * 0.8}px`;
    bit.animate(
      [
        { transform: `${centro} scale(0.4)`, opacity: 1 },
        { transform: `${centro} translate(${a}) scale(1.1)`, opacity: 0 },
      ],
      { duration: 650 + Math.random() * 250, easing: salida, fill: "both" },
    );
  }
  setTimeout(() => capa.remove(), 1000);
}
