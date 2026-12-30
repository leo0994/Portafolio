// Lo que pasa entre el disparo del botón y la tarjeta de gracias, en un solo
// lienzo: el avión da una vuelta, se acerca a la cámara y se clava en un vidrio
// con el logo. El vidrio estalla en trozos 3D y los ceros y unos arman el check.

export type Punto = { x: number; y: number };
type Caja = { left: number; top: number; width: number; height: number };
type Trozo = {
  puntos: Punto[]; // relativos a su centro
  centro: Punto;
  p: [number, number, number];
  v: [number, number, number];
  eje: [number, number, number];
  giro: number;
  vueltas: number;
};
type Chispa = Punto & { vx: number; vy: number; edad: number; vida: number; largo: number };
type Bit = Punto & {
  vx: number;
  vy: number;
  dato: string;
  edad: number;
  sale: number; // cuándo deja de volar suelto y busca su sitio
  desde?: Punto;
  meta?: Punto;
  curva: number;
};

const CAMARA = 900;
const VUELO = 1450;
const GRIETAS = 230;
const LUZ = "#00d9ff";
const BRILLO = "#dff9ff";
const ALAS = [
  "M21.5 2.5 2.8 9.6c-.7.3-.7 1.3 0 1.5L10 14z",
  "M21.5 2.5 10 14l2.9 7.2c.3.7 1.3.7 1.5 0z",
];

const azar = (a: number, b: number) => a + Math.random() * (b - a);
const tope = (t: number) => Math.min(1, Math.max(0, t));
const suave = (t: number) => tope(t) ** 2 * (3 - 2 * tope(t));
const unBit = () => (Math.random() < 0.5 ? "0" : "1");

// Recorta un trozo con los bordes de la tarjeta.
function recortar(puntos: Punto[], ancho: number, alto: number) {
  const lados: ["x" | "y", number, number][] = [
    ["x", 0, 1],
    ["x", ancho, -1],
    ["y", 0, 1],
    ["y", alto, -1],
  ];
  return lados.reduce((forma, [eje, borde, signo]) => {
    const dentro = (p: Punto) => (p[eje] - borde) * signo >= 0;
    return forma.flatMap((b, i) => {
      const a = forma[(i || forma.length) - 1];
      if (dentro(a) === dentro(b)) return dentro(b) ? [b] : [];
      const t = (borde - a[eje]) / (b[eje] - a[eje]);
      const corte = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      return dentro(b) ? [corte, b] : [corte];
    });
  }, puntos);
}

// Una curva que pasa por todos los puntos, dividida en pasos del mismo largo.
function camino(puntos: Punto[], pasos = 240) {
  const fino: Punto[] = [];
  for (let i = 0; i < puntos.length - 1; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(
      (k) => puntos[Math.min(puntos.length - 1, Math.max(0, i + k))],
    );
    for (let j = 0; j < 30; j++) {
      const t = j / 30;
      const en = (e: "x" | "y") =>
        0.5 *
        (2 * b[e] +
          (c[e] - a[e]) * t +
          (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t +
          (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3);
      fino.push({ x: en("x"), y: en("y") });
    }
  }
  fino.push(puntos[puntos.length - 1]);
  const largo = [0];
  for (let i = 1; i < fino.length; i++)
    largo.push(largo[i - 1] + Math.hypot(fino[i].x - fino[i - 1].x, fino[i].y - fino[i - 1].y));
  let k = 0;
  return Array.from({ length: pasos + 1 }, (_, i) => {
    const meta = (largo[largo.length - 1] * i) / pasos;
    while (k < fino.length - 2 && largo[k + 1] < meta) k++;
    const t = tope((meta - largo[k]) / (largo[k + 1] - largo[k] || 1));
    return {
      x: fino[k].x + (fino[k + 1].x - fino[k].x) * t,
      y: fino[k].y + (fino[k + 1].y - fino[k].y) * t,
    };
  });
}

// Sale disparado, se toma su tiempo frente a la cámara y cae cada vez más rápido.
const RITMO = (() => {
  const marcas = [
    [0, 1.9],
    [0.2, 1.25],
    [0.5, 1.1],
    [0.7, 0.55],
    [1, 2.1],
  ];
  const tabla = [0];
  for (let i = 1; i <= 100; i++) {
    const t = i / 100;
    const n = marcas.findIndex(([m]) => m >= t);
    const [t0, v0] = marcas[n - 1];
    const [t1, v1] = marcas[n];
    tabla.push(tabla[i - 1] + v0 + (v1 - v0) * suave((t - t0) / (t1 - t0)));
  }
  return (t: number) => {
    const i = Math.min(99, Math.floor(tope(t) * 100));
    return (tabla[i] + (tabla[i + 1] - tabla[i]) * (tope(t) * 100 - i)) / tabla[100];
  };
})();

/** Dibuja una vez, sin que se vea, cada cosa que usa la escena: la primera vez
 *  el navegador se traba un momento, y así no pasa en pleno vuelo. */
export function prepararEscena(logo: HTMLImageElement) {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = 300;
  lienzo.setAttribute("aria-hidden", "true");
  lienzo.style.cssText = "position:fixed;top:0;left:0;opacity:0.01;pointer-events:none";
  document.body.append(lienzo);
  const ctx = lienzo.getContext("2d")!;
  const luz = ctx.createRadialGradient(150, 150, 0, 150, 150, 150);
  luz.addColorStop(0, LUZ);
  luz.addColorStop(1, "transparent");
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, 300, 300);
  if (logo.complete && logo.naturalWidth) {
    ctx.drawImage(logo, 0, 0, 124, 124);
    ctx.fillStyle = ctx.createPattern(logo, "no-repeat")!;
    ctx.fill(new Path2D(ALAS[0]));
  }
  ctx.roundRect(20, 20, 200, 200, 16);
  ctx.stroke();
  ctx.clip();
  ctx.fillText("01", 50, 50);
  setTimeout(() => lienzo.remove(), 300);
}

export function crearEscena(dialogo: HTMLElement, logo: HTMLImageElement) {
  const ancho = innerWidth;
  const alto = innerHeight;
  // Un lienzo más grande no se nota y en el celular sí pesa.
  const densidad = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (ancho * alto)));
  const lienzo = document.createElement("canvas");
  lienzo.className = "sent-scene";
  lienzo.setAttribute("aria-hidden", "true");
  lienzo.width = ancho * densidad;
  lienzo.height = alto * densidad;
  lienzo.style.width = `${ancho}px`;
  lienzo.style.height = `${alto}px`;
  dialogo.append(lienzo);
  const ctx = lienzo.getContext("2d")!;
  const alas = ALAS.map((d) => new Path2D(d));
  const acento = getComputedStyle(dialogo).getPropertyValue("--accent-primary").trim();

  let reloj = 0;
  let antes = 0;
  let lento = 1; // velocidad de la escena: menos de 1 es cámara lenta
  let paso: ((dt: number) => boolean) | undefined; // la fase actual; true al terminar
  let listo: (() => void) | undefined;

  let vidrio: { caja: Caja; golpe: Punto; hoja: HTMLCanvasElement; edad: number } | undefined;
  let grietas: { lineas: { puntos: Punto[]; nace: number }[]; avance: number } | undefined;
  let trama: CanvasPattern | undefined;
  let trozos: Trozo[] = [];
  let chispas: Chispa[] = [];
  let bits: Bit[] = [];
  let ondas: (Punto & { edad: number; vida: number; radio: number })[] = [];
  let destello: (Punto & { edad: number }) | undefined;
  let tajo: { a: Punto; b: Punto; edad: number } | undefined;
  let avion: (Punto & { rumbo: number; talla: number; ladeo: number }) | undefined;
  let estela: (Punto & { edad: number; grosor: number })[] = [];

  const base = () => ctx.setTransform(densidad, 0, 0, densidad, 0, 0);

  const resplandor = (
    x: number,
    y: number,
    radio: number,
    fuerza: number,
    color = "0, 217, 255",
  ) => {
    const luz = ctx.createRadialGradient(x, y, 0, x, y, radio);
    luz.addColorStop(0, `rgba(${color}, ${fuerza})`);
    luz.addColorStop(0.4, `rgba(${color}, ${fuerza * 0.28})`);
    luz.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = luz;
    ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
  };

  const saltar = (
    { x, y }: Punto,
    cuantas: number,
    fuerza: number,
    rumbo = 0,
    abre = Math.PI,
  ) => {
    for (let i = 0; i < cuantas; i++) {
      const a = rumbo + azar(-abre, abre);
      const v = fuerza * azar(0.25, 1);
      chispas.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        edad: 0,
        vida: azar(0.35, 0.95),
        largo: azar(0.012, 0.03),
      });
    }
  };

  // ---------- dibujo ----------

  const pintarVidrio = () => {
    if (!vidrio) return;
    const { caja, golpe, hoja, edad } = vidrio;
    const entra = 1 - (1 - tope(edad / 0.5)) ** 4;
    const escala = 0.9 + 0.1 * entra;
    ctx.save();
    ctx.globalAlpha = entra;
    ctx.translate(
      caja.left + caja.width / 2,
      caja.top + caja.height / 2 + 26 * (1 - entra),
    );
    ctx.scale(escala, escala);
    ctx.translate(-caja.width / 2, -caja.height / 2);
    ctx.drawImage(hoja, 0, 0, caja.width, caja.height);
    ctx.beginPath();
    ctx.roundRect(0, 0, caja.width, caja.height, 16);
    ctx.clip();
    // Un reflejo que recorre el vidrio.
    const x = ((edad * 0.75) % 1.6) * (caja.width + 320) - 200;
    const reflejo = ctx.createLinearGradient(x, 0, x + 120, 50);
    reflejo.addColorStop(0, "rgba(255, 255, 255, 0)");
    reflejo.addColorStop(0.5, "rgba(255, 255, 255, 0.3)");
    reflejo.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = reflejo;
    ctx.fillRect(0, 0, caja.width, caja.height);
    if (avion) {
      // La luz del avión se refleja donde va a pegar.
      const lejos = Math.hypot(
        avion.x - caja.left - golpe.x,
        avion.y - caja.top - golpe.y,
      );
      resplandor(golpe.x, golpe.y, 170, 0.6 * tope(1 - lejos / 420));
    }
    if (grietas) {
      const { lineas, avance } = grietas;
      ctx.lineJoin = "round";
      for (const [color, grueso] of [
        ["rgba(0, 217, 255, 0.35)", 5],
        ["#ffffff", 1.4],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = grueso;
        ctx.beginPath();
        for (const { puntos: linea, nace } of lineas) {
          if (avance <= nace) continue;
          const hasta = Math.min(1, avance - nace) * 4;
          ctx.moveTo(linea[0].x, linea[0].y);
          for (let i = 1; i <= Math.min(linea.length - 1, Math.ceil(hasta)); i++) {
            const t = Math.min(1, hasta - i + 1);
            const a = linea[i - 1];
            const b = linea[i];
            ctx.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
          }
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const pintarTrozos = () => {
    if (!trozos.length || !trama) return;
    const mx = ancho / 2;
    const my = alto / 2;
    ctx.lineJoin = "round";
    for (const { puntos, centro, p, eje, giro } of trozos) {
      const cerca = CAMARA / (CAMARA - p[2]);
      const c = Math.cos(giro);
      const s = Math.sin(giro);
      const [x, y, z] = eje;
      // Primeras dos columnas de la rotación: hacia dónde queda cada lado.
      const a = c + x * x * (1 - c);
      const b = y * x * (1 - c) + z * s;
      const d = x * y * (1 - c) - z * s;
      const e = c + y * y * (1 - c);
      const frente = Math.abs(a * e - b * d);
      const k = densidad * cerca;
      ctx.setTransform(
        a * k,
        b * k,
        d * k,
        e * k,
        densidad * (mx + (p[0] - mx) * cerca),
        densidad * (my + (p[1] - my) * cerca),
      );
      ctx.globalAlpha = tope((620 - p[2]) / 260);
      ctx.beginPath();
      puntos.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      ctx.closePath();
      ctx.save();
      ctx.translate(-centro.x, -centro.y);
      ctx.fillStyle = trama;
      ctx.fill();
      ctx.restore();
      // Destella cuando le da la luz de frente.
      const luz = 0.08 + 0.55 * tope((frente - 0.82) / 0.18) * Math.abs(s);
      ctx.fillStyle = `rgba(223, 249, 255, ${luz})`;
      ctx.fill();
      ctx.strokeStyle = "rgba(190, 240, 255, 0.85)";
      ctx.lineWidth = 1 / cerca;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    base();
  };

  const pintarAvion = () => {
    ctx.lineCap = "round";
    for (const [color, grueso, fuerza] of [
      [LUZ, 3.4, 0.14],
      [LUZ, 1.5, 0.4],
      [BRILLO, 0.5, 0.95],
    ] as const) {
      ctx.strokeStyle = color;
      for (let i = 1; i < estela.length; i++) {
        const a = estela[i - 1];
        const b = estela[i];
        const vive = tope(1 - b.edad / 0.42);
        ctx.globalAlpha = fuerza * vive;
        ctx.lineWidth = Math.max(0.3, b.grosor * grueso * vive);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    if (!avion) return;
    const { x, y, rumbo, talla, ladeo } = avion;
    resplandor(x, y, 26 * talla, 0.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rumbo);
    // Al girar sobre sí mismo se ve más angosto, nunca como una línea.
    const canto = Math.cos(ladeo);
    ctx.scale(talla, talla * (Math.sign(canto) || 1) * Math.max(0.22, Math.abs(canto)));
    ctx.rotate(Math.PI / 4); // el dibujo apunta 45° hacia arriba
    ctx.translate(-12, -12);
    const luz = Math.sin(ladeo) * 0.25;
    ctx.fillStyle = `rgba(150, 238, 255, ${0.75 + luz})`;
    ctx.fill(alas[0]);
    ctx.fillStyle = `rgba(0, 140, 190, ${0.75 - luz})`;
    ctx.fill(alas[1]);
    ctx.strokeStyle = BRILLO;
    ctx.lineWidth = 1.1;
    ctx.lineJoin = "round";
    alas.forEach((ala) => ctx.stroke(ala));
    ctx.restore();
  };

  const pintarSueltos = () => {
    ctx.lineCap = "round";
    ctx.strokeStyle = BRILLO;
    for (const c of chispas) {
      const vive = 1 - c.edad / c.vida;
      ctx.globalAlpha = vive;
      ctx.lineWidth = 0.6 + 1.6 * vive;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x - c.vx * c.largo, c.y - c.vy * c.largo);
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 17px ui-monospace, Consolas, Menlo, monospace";
    for (const b of bits) {
      const llega = b.meta ? tope((b.edad - b.sale) / 0.5) : Number(Boolean(b.desde));
      const talla = densidad * (1 - 0.42 * llega);
      ctx.globalAlpha = b.meta ? 1 : tope(1 - b.edad / b.sale);
      ctx.fillStyle = b.desde ? acento : LUZ;
      ctx.setTransform(talla, 0, 0, talla, densidad * b.x, densidad * b.y);
      ctx.fillText(b.dato, 0, 0);
    }
    base();
    for (const o of ondas) {
      const t = tope(o.edad / o.vida);
      ctx.globalAlpha = (1 - t) ** 1.6;
      ctx.strokeStyle = LUZ;
      ctx.lineWidth = 1 + 9 * (1 - t);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.radio * (1 - (1 - t) ** 3), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (destello) {
      const t = tope(destello.edad / 0.32);
      resplandor(destello.x, destello.y, 120 + 300 * t, (1 - t) ** 2, "223, 249, 255");
    }
    if (tajo) {
      // Una línea de luz que cruza la tarjeta y se adelgaza.
      const { a, b, edad } = tajo;
      const punta = suave(edad / 0.1);
      const cola = suave((edad - 0.1) / 0.3);
      for (const [color, grueso] of [
        ["rgba(0, 217, 255, 0.4)", 13],
        ["#ffffff", 4],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = grueso * (1 - cola) + 0.2;
        ctx.beginPath();
        ctx.moveTo(a.x + (b.x - a.x) * cola, a.y + (b.y - a.y) * cola);
        ctx.lineTo(a.x + (b.x - a.x) * punta, a.y + (b.y - a.y) * punta);
        ctx.stroke();
      }
    }
  };

  // ---------- movimiento ----------

  const mover = (dt: number) => {
    if (vidrio) vidrio.edad += dt;
    for (const punto of estela) punto.edad += dt;
    estela = estela.filter((punto) => punto.edad < 0.42);
    for (const t of trozos) {
      t.v[1] += 1500 * dt;
      for (let i = 0; i < 3; i++) t.p[i] += t.v[i] * dt;
      t.giro += t.vueltas * dt;
    }
    trozos = trozos.filter((t) => t.p[2] < 620 && t.p[1] < alto + 260);
    const freno = Math.exp(-2.6 * dt);
    for (const c of chispas) {
      c.edad += dt;
      c.vx *= freno;
      c.vy = c.vy * freno + 420 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
    }
    chispas = chispas.filter((c) => c.edad < c.vida);
    const aire = Math.exp(-3.4 * dt);
    for (const b of bits) {
      b.edad += dt;
      if (b.meta && b.edad >= b.sale) {
        b.desde ??= { x: b.x, y: b.y };
        const u = suave((b.edad - b.sale) / 0.5);
        const dx = b.meta.x - b.desde.x;
        const dy = b.meta.y - b.desde.y;
        const lado = Math.sin(u * Math.PI) * b.curva;
        b.x = b.desde.x + dx * u - dy * lado;
        b.y = b.desde.y + dy * u + dx * lado;
      } else {
        b.vx *= aire;
        b.vy *= aire;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      if (Math.random() < 3 * dt) b.dato = unBit();
    }
    bits = bits.filter((b) => b.meta || b.edad < b.sale);
    for (const o of ondas) o.edad += dt;
    ondas = ondas.filter((o) => o.edad < o.vida);
    if (destello && (destello.edad += dt) > 0.32) destello = undefined;
    if (tajo && (tajo.edad += dt) > 0.4) tajo = undefined;
  };

  const cuadro = (ahora: number) => {
    // Si el navegador se atrasa, la escena espera en vez de saltar.
    const dt = (Math.min(48, Math.max(0, ahora - antes)) / 1000) * lento;
    antes = ahora;
    mover(dt);
    if (paso?.(dt)) {
      paso = undefined;
      listo?.();
      listo = undefined;
    }
    base();
    ctx.clearRect(0, 0, ancho, alto);
    pintarVidrio();
    pintarTrozos();
    pintarAvion();
    pintarSueltos();
    const sigue =
      paso || vidrio || tajo || destello || estela.length || trozos.length ||
      chispas.length || bits.length || ondas.length;
    reloj = sigue ? requestAnimationFrame(cuadro) : 0;
  };

  const fase = (hacer: (t: number, dt: number) => boolean) => {
    let t = 0;
    paso = (dt) => hacer((t += dt), dt);
    if (!reloj) {
      antes = performance.now();
      reloj = requestAnimationFrame(cuadro);
    }
    return new Promise<void>((resolve) => (listo = resolve));
  };

  // El vidrio se dibuja una vez y de ahí salen todos los trozos.
  const fundir = (caja: Caja, golpe: Punto) => {
    const hoja = document.createElement("canvas");
    hoja.width = Math.ceil(caja.width * densidad);
    hoja.height = Math.ceil(caja.height * densidad);
    const h = hoja.getContext("2d")!;
    h.scale(densidad, densidad);
    h.beginPath();
    h.roundRect(0.75, 0.75, caja.width - 1.5, caja.height - 1.5, 16);
    h.fillStyle = "rgba(24, 104, 150, 0.42)";
    h.fill();
    const vetas = h.createLinearGradient(0, 0, caja.width, caja.height * 0.6);
    for (const [en, fuerza] of [
      [0.18, 0.04],
      [0.32, 0.3],
      [0.44, 0.06],
      [0.6, 0.2],
      [0.74, 0.03],
    ])
      vetas.addColorStop(en, `rgba(255, 255, 255, ${fuerza})`);
    h.fillStyle = vetas;
    h.fill();
    h.strokeStyle = "rgba(186, 240, 255, 0.8)";
    h.lineWidth = 1.5;
    h.stroke();
    if (logo.complete && logo.naturalWidth)
      h.drawImage(logo, golpe.x - 62, golpe.y - 62, 124, 124);
    return hoja;
  };

  // Astillas en el golpe, trozos medianos y pedazos grandes en el borde.
  const quebrar = (caja: Caja, golpe: Punto) => {
    const rayos = 13;
    const vuelta = (Math.PI * 2) / rayos;
    const angulos = Array.from({ length: rayos }, (_, i) => (i + azar(-0.3, 0.3)) * vuelta);
    const radios = [0, 26, 74, 158, 1400].map((r) =>
      angulos.map(() => r * azar(0.78, 1.22)),
    );
    const en = (aro: number, i: number): Punto => ({
      x: golpe.x + Math.cos(angulos[i % rayos]) * radios[aro][i % rayos],
      y: golpe.y + Math.sin(angulos[i % rayos]) * radios[aro][i % rayos],
    });
    // Primero los rayos; cada aro nace cuando los rayos llegan a él.
    const lineas = angulos.map((_, i) => ({
      puntos: [0, 1, 2, 3, 4].map((aro) => en(aro, i)),
      nace: 0,
    }));
    for (let aro = 1; aro < 4; aro++)
      for (let i = 0; i < rayos; i++) 
        lineas.push({ puntos: [en(aro, i), en(aro, i + 1)], nace: aro / 4 - 0.02 });
    const pedazos: Trozo[] = [];
    for (let aro = 0; aro < 4; aro++)
      for (let i = 0; i < rayos; i++) {
        const forma = recortar(
          [en(aro, i), en(aro + 1, i), en(aro + 1, i + 1), en(aro, i + 1)],
          caja.width,
          caja.height,
        );
        if (forma.length < 3) continue;
        const centro = {
          x: forma.reduce((s, q) => s + q.x, 0) / forma.length,
          y: forma.reduce((s, q) => s + q.y, 0) / forma.length,
        };
        const rumbo = Math.atan2(centro.y - golpe.y, centro.x - golpe.x);
        const fuerza = [760, 600, 420, 250][aro] * azar(0.7, 1.3);
        const eje = [azar(-1, 1), azar(-1, 1), azar(-0.4, 0.4)];
        const norma = Math.hypot(...eje) || 1;
        pedazos.push({
          puntos: forma.map((q) => ({ x: q.x - centro.x, y: q.y - centro.y })),
          centro,
          p: [caja.left + centro.x, caja.top + centro.y, 0],
          v: [Math.cos(rumbo) * fuerza, Math.sin(rumbo) * fuerza - 190, azar(-160, 620)],
          eje: eje.map((n) => n / norma) as Trozo["eje"],
          giro: 0,
          vueltas: azar(2, 8) * (Math.random() < 0.5 ? -1 : 1),
        });
      }
    return { lineas, pedazos };
  };

  return {
    lienzo,

    /** El avión sale del botón, da la vuelta y llega al vidrio. */
    volar(desde: Punto, caja: Caja, blanco: Punto) {
      const golpe = { x: blanco.x - caja.left, y: blanco.y - caja.top };
      vidrio = { caja, golpe, hoja: fundir(caja, golpe), edad: 0 };
      const r = Math.min(ancho * 0.24, alto * 0.15, 150);
      // La vuelta queda a media altura, sin salirse de la pantalla.
      const cy = Math.max(r + 40, Math.min(desde.y - r * 1.5, alto * 0.55));
      const giro = [0, 45, 90, 135, 180, 225, 270, 315, 360].map((g) => ({
        x: desde.x - r + r * Math.cos((g * Math.PI) / 180),
        y: cy - r * Math.sin((g * Math.PI) / 180),
      }));
      const lado = Math.min(ancho - 44, blanco.x + Math.max(120, r * 1.5));
      const ruta = camino([
        desde,
        ...(desde.y - cy > 40 ? [{ x: desde.x, y: (desde.y + cy) / 2 }] : []),
        ...giro,
        { x: desde.x + r * 0.25, y: Math.max(48, Math.min(cy - r * 0.6, blanco.y - r * 0.9)) },
        { x: (desde.x + lado) / 2 + r * 0.3, y: Math.max(30, Math.min(cy - r, blanco.y - r * 1.75)) },
        { x: lado, y: Math.max(48, blanco.y - r * 1.15) },
        blanco,
      ]);
      const n = ruta.length - 1;
      let rastro = 0;
      let previo = 0;
      return fase((t, dt) => {
        const u = tope((t * 1000) / VUELO);
        const i = RITMO(u) * n;
        const k = Math.min(n - 1, Math.floor(i));
        const x = ruta[k].x + (ruta[k + 1].x - ruta[k].x) * (i - k);
        const y = ruta[k].y + (ruta[k + 1].y - ruta[k].y) * (i - k);
        const a = ruta[Math.max(0, k - 2)];
        const b = ruta[Math.min(n, k + 3)];
        // Se acerca a la cámara en lo alto y se aleja al caer sobre el vidrio.
        const cerca = Math.sin(Math.PI * tope((u - 0.42) / 0.58)) ** 1.5;
        const talla =
          1.5 + 0.7 * suave(u / 0.3) + 2.5 * cerca - 0.6 * suave((u - 0.85) / 0.15);
        avion = {
          x,
          y,
          rumbo: Math.atan2(b.y - a.y, b.x - a.x),
          talla,
          ladeo: Math.PI * 2 * suave((u - 0.5) / 0.4) + 0.5 * Math.sin(u * 9),
        };
        // Todos los pasos desde el cuadro anterior, para que la estela sea curva.
        const grosor = talla * 1.9;
        for (let j = previo + 1; j <= k; j++)
          estela.push({ ...ruta[j], edad: dt * (1 - (j - previo) / (i - previo)), grosor });
        estela.push({ x, y, edad: 0, grosor });
        previo = k;
        if ((rastro += dt) > 0.034) {
          rastro = 0;
          bits.push({
            x,
            y,
            vx: azar(-50, 50),
            vy: azar(10, 110),
            dato: unBit(),
            edad: 0,
            sale: azar(0.5, 0.9),
            curva: 0,
          });
        }
        return u === 1;
      });
    },

    /** El golpe: un instante de pausa mientras corren las grietas. */
    golpear() {
      const { caja, golpe, hoja } = vidrio!;
      const punto = { x: caja.left + golpe.x, y: caja.top + golpe.y };
      const { lineas, pedazos } = quebrar(caja, golpe);
      grietas = { lineas, avance: 0 };
      destello = { ...punto, edad: 0 };
      saltar(punto, 14, 520);
      lento = 0.55;
      return fase((t) => {
        const u = tope((t * 1000) / lento / GRIETAS);
        grietas!.avance = 1 - (1 - u) ** 2;
        if (u < 1) return false;
        trama = ctx.createPattern(hoja, "no-repeat")!;
        trama.setTransform(new DOMMatrix().scale(1 / densidad));
        trozos = pedazos;
        vidrio = grietas = avion = undefined;
        destello = { ...punto, edad: 0 };
        ondas.push({ ...punto, edad: 0, vida: 0.7, radio: Math.max(260, caja.width * 0.75) });
        saltar(punto, ancho < 640 ? 34 : 56, 1250);
        lento = 0.22; // cámara lenta; se recupera en armar()
        return true;
      });
    },

    /** Los ceros y unos saltan del golpe y arman el dibujo del check. */
    armar(metas: Punto[], centro: Punto) {
      metas.forEach((meta, i) => {
        const a = azar(0, Math.PI * 2);
        const v = azar(260, 1050);
        bits.push({
          ...centro,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          dato: unBit(),
          edad: 0,
          sale: 0.42 + (i / metas.length) * 0.32,
          meta,
          curva: azar(0.15, 0.5),
        });
      });
      let real = 0;
      return fase((t, dt) => {
        real += dt / lento;
        lento = 0.22 + 0.78 * suave((real - 0.12) / 0.4);
        if (t < 1.26) return false;
        // Se apagan en su sitio mientras se dibuja el check encima.
        for (const b of bits)
          Object.assign(b, { meta: undefined, vx: 0, vy: 0, edad: 0, sale: 0.45 });
        return true;
      });
    },

    /** El corte de salida: una línea de luz con chispas. */
    cortar(a: Punto, b: Punto) {
      lento = 1;
      tajo = { a, b, edad: 0 };
      const rumbo = Math.atan2(b.y - a.y, b.x - a.x);
      for (let i = 0; i <= 12; i++)
        saltar(
          { x: a.x + ((b.x - a.x) * i) / 12, y: a.y + ((b.y - a.y) * i) / 12 },
          3,
          420,
          rumbo,
          0.9,
        );
      void fase(() => true);
    },

    quitar() {
      cancelAnimationFrame(reloj);
      paso = undefined;
      listo?.();
      lienzo.remove();
    },
  };
}
