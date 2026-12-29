// Un vidrio con el logo que se rompe donde lo golpea el avión.

type Point = [number, number];

const SVG = "http://www.w3.org/2000/svg";
const SPOKES = 13;

const average = (points: Point[], axis: 0 | 1) =>
  points.reduce((sum, p) => sum + p[axis], 0) / points.length;
const within = (value: number, max: number) => Math.min(max, Math.max(0, value));

export function crearVidrio(
  parent: HTMLElement,
  box: DOMRect,
  [cx, cy]: Point,
  logo: string,
) {
  const layer = document.createElement("div");
  layer.className = "glass";
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
  // El logo es el blanco: queda justo donde pega el avión.
  layer.style.setProperty("--logo", `url("${logo}")`);
  layer.style.setProperty("--x", `${cx}px`);
  layer.style.setProperty("--y", `${cy}px`);
  const pane = document.createElement("div");
  pane.className = "glass-pane";
  layer.append(pane);
  parent.append(layer);
  pane.animate(
    [
      { opacity: 0, transform: "translateY(18px) scale(0.94)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: 380, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
  );

  // Cada trozo sale desde el golpe, gira y cae.
  const fall = (corners: Point[], angle: number, ring: number) => {
    const shard = document.createElement("div");
    shard.className = "glass-pane";
    shard.style.clipPath = `polygon(${corners.map(([x, y]) => `${x}px ${y}px`).join()})`;
    const x = within(average(corners, 0), box.width);
    const y = within(average(corners, 1), box.height);
    shard.style.transformOrigin = `${x}px ${y}px`;
    layer.append(shard);

    const force = [230, 170, 95][ring] * (0.7 + Math.random() * 0.6);
    const dx = Math.cos(angle) * force;
    const dy = Math.sin(angle) * force;
    const axis = `${Math.random() - 0.5}, ${Math.random() - 0.5}, ${Math.random() * 0.6}`;
    const turn = 120 + Math.random() * 260;
    return shard.animate(
      [
        {
          transform: "none",
          opacity: 1,
          easing: "cubic-bezier(0.1, 0.8, 0.4, 1)",
        },
        {
          transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) rotate3d(${axis}, ${turn * 0.45}deg)`,
          opacity: 1,
          offset: 0.38,
          easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
        },
        {
          transform: `translate(${dx}px, ${dy + 330}px) rotate3d(${axis}, ${turn}deg)`,
          opacity: 0,
        },
      ],
      { duration: 1050 + Math.random() * 450, delay: 70 + ring * 25, fill: "both" },
    ).finished;
  };

  return {
    romper() {
      const step = (Math.PI * 2) / SPOKES;
      const angles = Array.from(
        { length: SPOKES },
        (_, i) => i * step + (Math.random() - 0.5) * step * 0.6,
      );
      // Astillas en el golpe, trozos medianos y pedazos grandes en el borde.
      const jag = (r: number) =>
        angles.map(() => r * box.width * (0.75 + Math.random() * 0.5));
      const rings = [
        angles.map(() => 0),
        jag(0.13),
        jag(0.36),
        angles.map(() => (box.width + box.height) * 1.5),
      ];
      const at = (ring: number, i: number): Point => {
        const k = i % SPOKES;
        return [
          cx + Math.cos(angles[k]) * rings[ring][k],
          cy + Math.sin(angles[k]) * rings[ring][k],
        ];
      };

      const cracks = document.createElementNS(SVG, "svg");
      cracks.setAttribute("class", "glass-cracks");
      const falls: Promise<unknown>[] = [];
      for (let ring = 0; ring < 3; ring++) {
        for (let i = 0; i < SPOKES; i++) {
          const corners = [
            at(ring, i),
            at(ring + 1, i),
            at(ring + 1, i + 1),
            at(ring, i + 1),
          ];
          const line = document.createElementNS(SVG, "polygon");
          line.setAttribute("points", corners.map((p) => p.join()).join(" "));
          cracks.append(line);
          falls.push(fall(corners, angles[i] + step / 2, ring));
        }
      }
      pane.remove();
      layer.append(cracks);
      cracks.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
        duration: 260,
        fill: "forwards",
      });
      Promise.allSettled(falls).then(() => layer.remove());
    },
  };
}
