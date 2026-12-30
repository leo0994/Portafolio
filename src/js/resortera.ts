// El botón de enviar es una resortera: su contorno se aplana en un elástico,
// que se tensa mientras se envía y dispara el avión cuando el mensaje sale.

const SVG = "http://www.w3.org/2000/svg";
const PLANE = [
  "M21.5 2.5 2.8 9.6c-.7.3-.7 1.3 0 1.5l7.2 2.9 2.9 7.2c.3.7 1.3.7 1.5 0z",
  "M10 14 21.5 2.5",
];
const LIFT = 14; // el elástico sube para no tapar el texto de abajo
const GRIP = 5; // distancia entre el centro del avión y el elástico

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
const out = (t: number) => 1 - (1 - clamp(t)) ** 3;
const back = (t: number) => {
  const u = clamp(t) - 1;
  return 1 + 2.6 * u ** 3 + 1.6 * u ** 2;
};

const make = (tag: string, parent: Element, attrs: Record<string, string> = {}) => {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.append(node);
  return node;
};

export function crearResortera(
  button: HTMLButtonElement,
  form: HTMLElement,
  icon: Element,
  calm: () => boolean,
) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "sling");
  svg.setAttribute("aria-hidden", "true");
  button.prepend(svg);
  const scene = make("g", svg);
  const glow = make("circle", scene, { class: "sling-glow" });
  const wave = make("ellipse", scene, { class: "sling-wave" });
  const beam = make("path", scene, { class: "sling-beam" });
  const halo = make("path", scene, { class: "sling-halo" });
  const band = make("path", scene, { class: "sling-band" });
  const pins = [-1, 1].map(() => make("circle", scene, { class: "sling-pin" }));
  const ring = make("circle", scene, {
    class: "sling-ring",
    r: "27",
    pathLength: "100",
  });
  const bits = Array.from({ length: 12 }, () =>
    make("text", scene, { class: "sling-bit" }),
  );
  const sparks = Array.from({ length: 14 }, (_, i) => ({
    node: make("path", scene, { class: "sling-spark" }),
    angle: -Math.PI * ((i + 0.5) / 14),
    reach: 46 + ((i * 37) % 50),
  }));
  const plane = make("g", scene, { class: "sling-plane" });
  PLANE.forEach((d) => make("path", plane, { d }));

  let mode: "rest" | "pull" | "fire" | "string" | "return" = "rest";
  let since = 0;
  let frame = 0;
  let half = { w: 97, h: 25 };
  let home = { x: 0, y: 0 };
  let pulled = 0; // cuánto está estirado ahora
  let from = 0; // cuánto lo estaba al cambiar de fase
  let falling = false;
  let shot: ((at: { x: number; y: number }) => void) | undefined;

  const drawBand = (h: number, d: number, taut: boolean, base: number) => {
    const { w } = half;
    let path = `M${-w} ${base}Q0 ${base + d * 2} ${w} ${base}`;
    if (h > 0.6) {
      const x = w - h;
      path = `M${-x} ${base - h}H${x}A${h} ${h} 0 0 1 ${x} ${base + h}H${-x}A${h} ${h} 0 0 1 ${-x} ${base - h}Z`;
    } else if (taut) {
      const y = base + d * 0.55;
      path = `M${-w} ${base}Q${-w * 0.3} ${y} 0 ${base + d}Q${w * 0.3} ${y} ${w} ${base}`;
    }
    band.setAttribute("d", path);
    halo.setAttribute("d", path);
    const flat = 1 - clamp(h / half.h);
    halo.setAttribute("opacity", String(flat * clamp(0.1 + Math.abs(d) / 70)));
    band.setAttribute("fill-opacity", h > 0.6 ? "1" : "0");
    band.setAttribute("stroke-width", String(mix(1, 3, flat)));
    band.setAttribute("stroke-opacity", String(mix(0.25, 1, flat)));
    pins.forEach((pin, i) => {
      pin.setAttribute("cx", String(i ? w : -w));
      pin.setAttribute("cy", String(base));
      pin.setAttribute("r", String(5 * soft((flat - 0.6) / 0.4)));
    });
  };

  const drawPlane = (x: number, y: number, turn: number, size: number, alpha = 1) => {
    plane.setAttribute(
      "transform",
      `translate(${x} ${y}) rotate(${turn}) scale(${size}) translate(-12 -12)`,
    );
    plane.setAttribute("opacity", String(alpha));
    // Sobre el botón lleva el color del texto; en el aire, el celeste.
    plane.classList.toggle("on-button", Math.abs(turn) < 20);
  };

  // Ceros y unos que el avión absorbe mientras se carga, y un arco que gira
  // para que se note que sigue trabajando.
  const drawCharge = (t: number, power: number, x: number, y: number) => {
    bits.forEach((bit, i) => {
      const p = (t / 900 + i / bits.length) % 1;
      // Llegan de arriba y de los lados: abajo está el texto de estado.
      const angle = -Math.PI * (0.04 + 0.92 * ((i * 0.382) % 1)) + p * 0.7;
      const reach = 96 * (1 - p * p) + 8;
      bit.setAttribute("x", String(x + Math.cos(angle) * reach));
      bit.setAttribute("y", String(y + 5 + Math.sin(angle) * reach));
      bit.setAttribute("opacity", String(Math.sin(p * Math.PI) * power));
      if (p < 0.03 || !bit.textContent)
        bit.textContent = Math.random() < 0.5 ? "0" : "1";
    });
    for (const node of [glow, ring]) {
      node.setAttribute("cx", String(x));
      node.setAttribute("cy", String(y));
    }
    glow.setAttribute("r", String(power * (30 + Math.sin(t / 130) * 4)));
    ring.setAttribute("opacity", String(power * 0.9));
    ring.setAttribute("stroke-dasharray", `${22 + 14 * Math.sin(t / 420)} 100`);
    ring.setAttribute("stroke-dashoffset", String(-t / 9));
  };

  // El tiro: una onda sobre el elástico, chispas y un rayo hacia arriba.
  const drawBlast = (v: number) => {
    const p = clamp(v / 520);
    const y = -LIFT;
    wave.setAttribute("cy", String(y));
    wave.setAttribute("rx", String(20 + half.w * 1.25 * out(p)));
    wave.setAttribute("ry", String(6 + 30 * out(p)));
    wave.setAttribute("opacity", String((1 - p) ** 1.5));
    beam.setAttribute("d", `M-7 ${y}L0 ${y - 40 - 330 * out(p * 1.6)}L7 ${y}Z`);
    beam.setAttribute("opacity", String((1 - clamp(p * 1.4)) * 0.8));
    for (const { node, angle, reach } of sparks) {
      const far = reach * out(p) + 12;
      const near = far - 16 * (1 - p);
      const at = (r: number) =>
        `${Math.cos(angle) * r * 1.5} ${y + Math.sin(angle) * r}`;
      node.setAttribute("d", `M${at(near)}L${at(far)}`);
      node.setAttribute("opacity", String(1 - p));
    }
  };
  const noBlast = () =>
    [wave, beam, ...sparks.map(({ node }) => node)].forEach((node) =>
      node.setAttribute("opacity", "0"),
    );

  const settle = () => {
    mode = "rest";
    pulled = 0;
    form.classList.remove("is-sling", "is-sling-text");
  };

  const drawPull = (t: number) => {
    const go = soft(t / 340);
    const squash = soft((t - 120) / 300);
    const power = out((t - 400) / 480);
    const base = -LIFT * squash;
    const hold =
      Math.min(6, t / 1200) + Math.sin(t / 240) * 2 + Math.sin(t / 19) * 0.7;
    pulled = power * (38 + hold);
    drawBand(half.h * (1 - squash), pulled, true, base);
    const y = mix(home.y, base - GRIP, go) + pulled - Math.sin(go * Math.PI) * 14;
    drawPlane(mix(home.x, 0, go), y, -45 * go, mix(20 / 24, 1.5, go));
    drawCharge(t, power, 0, y);
  };

  const drawFire = (t: number) => {
    const shoot = clamp((t - 200) / 90);
    if (shoot < 1) {
      pulled = (from + 10 * out(t / 200)) * (1 - shoot * shoot);
      drawBand(0, pulled, true, -LIFT);
      drawPlane(0, -LIFT - GRIP + pulled, -45, 1.5);
      drawCharge(t, 1 - shoot, 0, -LIFT - GRIP + pulled);
      return;
    }
    if (shot) {
      const box = button.getBoundingClientRect();
      shot({
        x: box.left + box.width / 2,
        y: box.top + box.height / 2 - LIFT - GRIP,
      });
      shot = undefined;
      drawPlane(0, 0, -45, 1.5, 0);
      drawCharge(0, 0, 0, 0);
    }
    // El elástico queda vibrando.
    const v = t - 290;
    pulled = v > 1500 ? 0 : -30 * Math.exp(-v / 260) * Math.sin(v / 15);
    drawBand(0, pulled, false, -LIFT);
    drawBlast(v);
    if (v > 1500) mode = "string";
  };

  const drawReturn = (t: number) => {
    const drop = falling ? 360 : 0;
    const v = t - drop;
    let y = -LIFT - GRIP;
    let alpha = 1;
    if (v < 0) {
      const p = t / drop;
      y -= 190 * (1 - p * p);
      alpha = clamp(p * 2.5);
      pulled = 0;
    } else {
      pulled = falling
        ? 24 * Math.exp(-v / 170) * Math.sin(v / 48)
        : from * Math.exp(-v / 110) * Math.cos(v / 55);
      y += pulled;
    }
    const open = clamp((v - (falling ? 420 : 260)) / 460);
    const go = soft(open);
    if (open > 0.35) form.classList.add("is-sling-text");
    drawBand(open ? half.h * back(open) : 0, pulled, true, -LIFT * (1 - go));
    drawPlane(
      mix(0, home.x, go),
      mix(y, home.y, go),
      -45 * (1 - go),
      mix(1.5, 20 / 24, go),
      alpha,
    );
    drawCharge(0, 0, 0, 0);
    if (open === 1) settle();
  };

  const draw = (now: number) => {
    const t = Math.max(0, now - since);
    if (mode === "pull") drawPull(t);
    else if (mode === "fire") drawFire(t);
    else if (mode === "return") drawReturn(t);
    if (mode !== "rest" && mode !== "string") frame = requestAnimationFrame(draw);
  };

  const start = (next: "pull" | "fire" | "return") => {
    cancelAnimationFrame(frame);
    mode = next;
    from = pulled;
    noBlast();
    since = performance.now();
    draw(since);
  };

  return {
    /** Al hacer clic: el botón se aplana en un elástico y se tensa. */
    tensar() {
      if (mode === "pull" || calm()) return;
      cancelAnimationFrame(frame);
      settle();
      const box = button.getBoundingClientRect();
      const mark = icon.getBoundingClientRect();
      const zoom = box.width / button.offsetWidth || 1; // el hover lo agranda
      half = { w: button.offsetWidth / 2 - 1, h: button.offsetHeight / 2 - 0.5 };
      home = {
        x: (mark.left + mark.width / 2 - box.left - box.width / 2) / zoom,
        y: (mark.top + mark.height / 2 - box.top - box.height / 2) / zoom,
      };
      svg.style.setProperty("--fill", getComputedStyle(button).backgroundColor);
      scene.setAttribute(
        "transform",
        `translate(${button.offsetWidth / 2 - button.clientLeft} ${button.offsetHeight / 2 - button.clientTop})`,
      );
      form.classList.add("is-sling");
      start("pull");
    },
    /** Dispara y devuelve el punto de la pantalla donde el avión se suelta. */
    async disparar() {
      // Un envío muy rápido deja leer "Enviando..." antes del tiro.
      const wait = 2000 - (performance.now() - since);
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, wait)));
      return new Promise<{ x: number; y: number }>((resolve) => {
        shot = resolve;
        start("fire");
      });
    },
    /** El envío falló: el elástico se afloja y vuelve a ser botón. */
    aflojar() {
      if (mode !== "pull") return;
      falling = false;
      start("return");
    },
    /** El avión regresa, cae en el elástico y el botón se vuelve a inflar. */
    volver() {
      if (mode === "rest" || mode === "return") return;
      falling = true;
      start("return");
    },
  };
}
