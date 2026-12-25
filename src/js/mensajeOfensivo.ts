// Detecta insultos, amenazas y comentarios sobre la vida personal, en español e
// inglés, antes de enviar el formulario.
// Las palabras con usos normales ("perra", "bruto", "HP") solo cuentan dentro de
// una frase ofensiva, para no rechazar a un cliente por error.

const INSULTS = [
  // Español
  "(?:hij|ij|j)[aeiou]*put[a-z]*", "hijuepucha", "hijuemadre", "hdps?", "hptas?", "hpt",
  "hij[ao]s? de (?:la |tu |su )?(?:gran )?(?:put[ao]|perra|chingada|verga|mierda)",
  "put[ao]s?", "putit[ao]s?", "put(?:azo|ada|on|ona)s?", "ptm", "lptm", "ctm", "vrg", "mrd",
  "malparid[ao]s?", "malpari[ao]s?", "malnacid[ao]s?", "gonorreas?", "bastard[ao]s?", "desgraciad[ao]s?",
  "care ?(?:vergas?|pichas?|culos?|monda|chimbas?)", "vergas?", "pichas?", "pingas?", "comepingas?", "culos?",
  "comemierdas?", "mierd(?:as?|os[ao]s?|ero)", "cagad[ao]s?", "cagon(?:es|a|as)?", "me cago en",
  "pendej(?:[ao]s?|adas?)", "cabron(?:es|a|as)?", "imbecil(?:es)?", "idiot(?:as?|ez)",
  "estupid(?:[ao]s?|ez|eces)", "tarad[ao]s?", "cretin[ao]s?", "patan(?:es)?", "zoquetes?",
  "subnormal(?:es)?", "mongolic[ao]s?", "pelotud[ao]s?", "bolud[ao]s?", "gilipollas",
  "(?:gue|hue|we)[vb]?on(?:es|a|as)?", "culer[ao]s?", "culia(?:o|d[ao])s?",
  "maricon(?:es)?", "maricas?", "jotos?", "sudacas?", "singad?[ao]s?",
  "mama(?:huevos?|guevos?|vergas?|pingas?|das?)", "cerotes?", "coño",
  "conch(?:a|e) ?(?:de )?(?:tu|su) ?ma(?:d?re)", "chinga(?:d[ao]s?|r|te|tumadre)?",
  "(?:chupa|mama|jala)(?:me)?(?:la|melo|mela)", "jodete", "jodanse", "pudrete", "que te jodan",
  "(?:vete|vayase|vayanse|andate|anda|largate) (?:a la (?:chingada|porra)|al (?:carajo|diablo|infierno)|alv)",
  "(?:eres|sos|es|maldita|pinche) (?:una? )?(?:perra|zorra)", "te odio", "me das asco",
  // Inglés
  "fuck[a-z]*", "f ?u?c?k (?:you|u|off)", "motherfuck[a-z]*", "stfu", "gtfo", "shit(?:s|ty|head)?", "bullshit",
  "bitch(?:es|y)?", "(?:ass|a ?)holes?", "(?:dumb|jack)ass(?:es)?", "cunts?", "dickheads?", "suck my",
  "bastards?", "faggots?", "fags?", "nigg(?:er|a)s?", "idiots?", "morons?", "whores?", "sluts?",
  "retards?", "retarded", "wankers?", "twats?", "pricks?", "scumbags?", "douchebags?", "puss(?:y|ies)",
  "piece of (?:crap|trash|garbage)", "piss off", "go to hell", "screw you", "i hate you",
];

// Solo son insulto si van dirigidos a alguien: "eres un payaso", "pedazo de animal".
const MILD_ES =
  "tont|bob|brut|inutil|fe|gord|basura|animal|payas|rata|ladron|estafador|ratero|mediocre|fracasad|" +
  "perdedor|patetic|ridicul|burr|mens|babos|sap|cerd|cochin|asqueros|asco|estorbo|infeliz|infelic|" +
  "retrasad|anormal|mamon|play|perr|vag|nac|mugros|miserable|cobarde|escoria|porqueria";
const MILD_EN =
  "stupid|dumb|ugly|pathetic|worthless|losers?|trash|garbage|disgusting|useless|clowns?|pigs?|scum|creeps?";
const AIMED = [
  "(?:eres|sos|usted es|pedazo de|maldit[ao]s?|pinches?)(?: muy| bien| tan| todo)?(?: una?)?" +
    `(?: gran| maldit[ao]| pinche)? (?:${MILD_ES})(?:[ao]|es)?s?`,
  "maldit[ao]s? (?:seas?|sean)",
  `(?:you are|youre|ur|you|u r)(?: so| such| really| just)?(?: an?| all)?(?: fat)? (?:${MILD_EN})`,
];

// "hp" es insulto, menos cuando se habla de la marca o de caballos de fuerza.
const HP_AIMED =
  /(?<![a-zñ])(?:eres|sos|tan|todo un|maldit[ao]s?|pinches?|partida de|par de) (?:un |tan |todo un )?(?:h ?p|hps)(?![a-zñ])/;
const HP = /(?<![a-zñ0-9])(?<!\d )(?:h ?p|hps)(?![a-zñ0-9])/;
const HP_BRAND =
  /(?<![a-zñ])(?:laptops?|compu[a-z]*|ordenador(?:es)?|portatil(?:es)?|impresoras?|printers?|notebooks?|pcs?|equipos?|servidor(?:es)?|servers?|monitor(?:es)?|pantallas?|marcas?|modelos?|tintas?|toner|cartuchos?|drivers?|windows|pavilion|envy|omen|victus|elitebook|probook|deskjet|laserjet|officejet|dell|lenovo|epson|motor(?:es)?|caballos)(?![a-zñ])/;

const HARM_ES =
  "matar|golpear|pegar(?= *$| una? | duro)|quebrar|reventar|apuñalar|disparar|destruir|violar|lastimar|" +
  "secuestrar|hacer daño|(?:romper|partir) (?:la|el|los|las|tu) (?:cara|jeta|madre|hocico|huesos|piernas|alma)";
const HARM_EN = "kill|murder|hurt|beat|stab|shoot|rape|destroy";

const THREATS = [
  `(?:te|los|les|lo|la) (?:voy|vamos|van|va) a (?:${HARM_ES})`,
  `(?:voy|vamos|van|va) a (?:matar|golpear|quebrar|reventar|apuñalar|disparar|destruir|violar|lastimar|secuestrar)(?:te|los|les)`,
  "te (?:mato|matare|quiebro|reviento|parto la cara|rompo la cara)",
  "(?:vas|van) a morir", "te vas a morir", "muerete", "ojala (?:te|se) (?:mueras?|maten|pudras?)",
  "matate", "suicidate", "drop dead",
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
  `(?<![a-zñ])(?:${[...INSULTS, ...AIMED, ...THREATS, ...PERSONAL].join("|")})(?![a-zñ])`,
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
      (version) =>
        OFFENSIVE.test(version) ||
        HP_AIMED.test(version) ||
        (HP.test(version) && !HP_BRAND.test(version)),
    );
  });
}
