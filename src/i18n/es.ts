import es from "../../public/locales/es/translation.json";

// Texto en español para el HTML del build: es lo que leen Google y las vistas
// previas antes de que el JavaScript traduzca la página.
export const t = (key: string): string =>
  (es as unknown as Record<string, string>)[key] ?? key;

export const typedStrings = es.typed_strings;
