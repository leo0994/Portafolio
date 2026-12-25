// Detecta insultos, amenazas y comentarios sobre la vida personal, en español e
// inglés, antes de enviar el formulario.
// Las palabras con usos normales ("perra", "zorra", "verga") solo cuentan dentro
// de una frase ofensiva, para no rechazar a un cliente por error.

const INSULTS = [
  "hijo ?de ?(?:la ?gran ?)?puta", "hijueputas?", "hijuepucha", "hdp", "hpta",
  "put[ao]s?", "putit[ao]s?", "malparid[ao]s?", "malnacid[ao]s?",
  "carever?gas?", "carepichas?", "pichas?", "comemierdas?", "mierdas?",
  "pendej[ao]s?", "cabron(?:es|a|as)?", "imbecil(?:es)?", "idiotas?",
  "estupid[ao]s?", "maricon(?:es)?", "maricas?", "culer[ao]s?",
  "mamahuevos?", "mamaguevos?", "gilipollas", "cerotes?", "coño",
  "(?:a|vale|mi|la) verga", "(?:eres|sos|es|maldita|pinche) (?:una? )?(?:perra|zorra)",
  "fuck(?:s|ed|er|ers|ing)?", "motherfuck(?:er|ers|ing)", "shit(?:s|ty)?", "bullshit",
  "bitch(?:es)?", "assholes?", "cunts?", "dickheads?", "bastards?", "faggots?",
  "nigg(?:er|a)s?", "idiots?", "morons?", "whores?", "sluts?",
];

const HARM_ES =
  "matar|golpear|pegar(?= *$| una? | duro)|quebrar|reventar|apuñalar|disparar|destruir|violar|lastimar|" +
  "secuestrar|hacer daño|(?:romper|partir) (?:la|el|los|las|tu) (?:cara|jeta|madre|hocico|huesos|piernas|alma)";
const HARM_EN = "kill|murder|hurt|beat|stab|shoot|rape|destroy";

const THREATS = [
  `(?:te|los|les|lo|la) (?:voy|vamos|van|va) a (?:${HARM_ES})`,
  `(?:voy|vamos|van|va) a (?:matar|golpear|quebrar|reventar|apuñalar|disparar|destruir|violar|lastimar|secuestrar)(?:te|los|les)`,
  "te (?:mato|matare|quiebro|reviento|parto la cara|rompo la cara)",
  "(?:vas|van) a morir", "te vas a morir", "muerete", "ojala te mueras",
  "(?<!no )te vas a arrepentir", "(?:se|sabemos) donde vives?", "(?:se|sabemos) donde vivis",
  `(?:i will|ill|im going to|i am going to|im gonna|gonna|we will|well) (?:${HARM_EN}) (?:you|u|your family)`,
  "kill (?:yourself|urself)", "kys", "you (?:will|are going to|are gonna) die", "youre going to die",
  "i know where you live", "watch your back",
];

const PERSONAL = [
  "tu (?:ex ?)?(?:novi(?:a|ecita)|pareja|espos(?:a|ita)|mujer|prometida|jeva)",
  "(?:novia|pareja|esposa|mujer) (?:tuya|de leo)", "leos (?:girlfriend|wife|gf)",
  "(?:your|ur) (?:ex ?)?(?:girlfriend|gf|wife|fiancee)",
];

const OFFENSIVE = new RegExp(
  `(?<![a-zñ])(?:${[...INSULTS, ...THREATS, ...PERSONAL].join("|")})(?![a-zñ])`,
);

const LOOKALIKES: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "@": "a", $: "s",
};

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFC")
    .replace(/ñ/g, "\u0001")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0001/g, "ñ")
    // "m1erd@" → "mierda", sin tocar cantidades ni teléfonos.
    .replace(/[a-zñ0-9@$]+/g, (word) =>
      /[a-zñ]/.test(word) ? word.replace(/[01345@$]/g, (c) => LOOKALIKES[c]) : word,
    )
    .replace(/['’]/g, "")
    .replace(/[^a-zñ0-9]+/g, " ")
    // "p u t a" → "puta"
    .replace(/(?<![a-zñ0-9])(?:[a-zñ] ){2,}[a-zñ](?![a-zñ0-9])/g, (run) =>
      run.replace(/ /g, ""),
    );

export function esMensajeOfensivo(...texts: string[]) {
  return texts.some((text) => {
    const clean = normalize(text);
    // "puuuta" → "puta" y "perrrra" → "perra"
    return [clean.replace(/(.)\1{2,}/g, "$1"), clean.replace(/(.)\1{2,}/g, "$1$1")].some(
      (version) => OFFENSIVE.test(version),
    );
  });
}
