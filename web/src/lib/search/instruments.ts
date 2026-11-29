/**
 * Lista canônica de instrumentos. `key` é o que vai em users.instrument
 * (opcionalmente com parte: "violin:2"). `aliases` em minúsculas, sem acento,
 * em português e inglês. A ordem importa: entradas mais específicas primeiro
 * (ex.: "bass clarinet" antes de "clarinet", "alto saxophone" antes de "alto").
 * SUPOSIÇÃO: lista inicial baseada nas pastas dos Hinos da Harpa; ampliar à vontade.
 */
export type Instrument = { key: string; label: string; family: string; aliases: string[] };

export const INSTRUMENTS: Instrument[] = [
  { key: "full-score", label: "Grade (partitura geral)", family: "Geral", aliases: ["full score", "partitura geral", "partitura completa", "grade", "score", "maestro", "regente"] },
  { key: "chords", label: "Cifra", family: "Geral", aliases: ["cifra reduzida", "cifra", "cifras", "lead sheet", "chords"] },
  { key: "piccolo", label: "Flautim", family: "Madeiras", aliases: ["flautim", "piccolo"] },
  { key: "flute", label: "Flauta", family: "Madeiras", aliases: ["flauta transversal", "flauta", "flute"] },
  { key: "english-horn", label: "Corne inglês", family: "Madeiras", aliases: ["corne ingles", "english horn", "cor anglais"] },
  { key: "oboe", label: "Oboé", family: "Madeiras", aliases: ["oboe"] },
  { key: "bass-clarinet", label: "Clarone", family: "Madeiras", aliases: ["clarone", "clarinete baixo", "bass clarinet"] },
  { key: "clarinet", label: "Clarinete", family: "Madeiras", aliases: ["clarinete", "clarinet", "requinta"] },
  { key: "bassoon", label: "Fagote", family: "Madeiras", aliases: ["fagote", "bassoon", "contrafagote", "contrabassoon"] },
  { key: "soprano-sax", label: "Sax soprano", family: "Madeiras", aliases: ["sax soprano", "saxofone soprano", "soprano saxophone", "soprano sax"] },
  { key: "alto-sax", label: "Sax alto", family: "Madeiras", aliases: ["sax alto", "saxofone alto", "alto saxophone", "alto sax"] },
  { key: "tenor-sax", label: "Sax tenor", family: "Madeiras", aliases: ["sax tenor", "saxofone tenor", "tenor saxophone", "tenor sax"] },
  { key: "baritone-sax", label: "Sax barítono", family: "Madeiras", aliases: ["sax baritono", "saxofone baritono", "baritone saxophone", "baritone sax"] },
  { key: "french-horn", label: "Trompa", family: "Metais", aliases: ["trompa", "french horn", "horn"] },
  { key: "flugelhorn", label: "Flugelhorn", family: "Metais", aliases: ["flugelhorn", "flugel"] },
  { key: "trumpet", label: "Trompete", family: "Metais", aliases: ["trompete", "trumpet", "cornet", "cornetim"] },
  { key: "bass-trombone", label: "Trombone baixo", family: "Metais", aliases: ["trombone baixo", "bass trombone"] },
  { key: "trombone", label: "Trombone", family: "Metais", aliases: ["trombone"] },
  { key: "euphonium", label: "Bombardino", family: "Metais", aliases: ["bombardino", "euphonium", "eufonio", "baritone horn", "baritono"] },
  { key: "tuba", label: "Tuba", family: "Metais", aliases: ["tuba", "souza", "sousaphone"] },
  { key: "timpani", label: "Tímpano", family: "Percussão", aliases: ["timpano", "timpanos", "timpani", "tympani"] },
  { key: "drums", label: "Bateria", family: "Percussão", aliases: ["bateria", "drum set", "drumset", "drums", "drum kit"] },
  { key: "cymbals", label: "Pratos", family: "Percussão", aliases: ["pratos", "cymbals", "cymbal"] },
  { key: "glockenspiel", label: "Glockenspiel / Lira", family: "Percussão", aliases: ["glockenspiel", "lira", "bells", "xilofone", "xylophone", "vibrafone"] },
  { key: "percussion", label: "Percussão", family: "Percussão", aliases: ["percussao", "percussion", "caixa", "snare", "bumbo", "bass drum"] },
  { key: "bass-guitar", label: "Baixo elétrico", family: "Banda", aliases: ["baixo eletrico", "bass guitar", "electric bass", "contrabaixo eletrico"] },
  { key: "violin", label: "Violino", family: "Cordas", aliases: ["violino", "violinos", "violin", "violins"] },
  { key: "viola", label: "Viola", family: "Cordas", aliases: ["viola", "violas"] },
  { key: "cello", label: "Violoncelo", family: "Cordas", aliases: ["violoncelo", "violoncello", "cello", "celo"] },
  { key: "double-bass", label: "Contrabaixo acústico", family: "Cordas", aliases: ["contrabaixo acustico", "contrabaixo", "contrabass", "double bass", "string bass"] },
  { key: "acoustic-guitar", label: "Violão", family: "Banda", aliases: ["violao", "acoustic guitar"] },
  { key: "electric-guitar", label: "Guitarra", family: "Banda", aliases: ["guitarra", "electric guitar", "guitar"] },
  { key: "piano", label: "Piano", family: "Teclas", aliases: ["piano"] },
  { key: "organ", label: "Órgão", family: "Teclas", aliases: ["orgao", "organ"] },
  { key: "keyboard", label: "Teclado", family: "Teclas", aliases: ["teclado", "keyboard", "synth"] },
  { key: "vocals", label: "Voz / Coral", family: "Vozes", aliases: ["soprano", "contralto", "tenor", "satb", "coral", "coro", "choir", "vocal", "voz", "vozes", "melodia"] },
];

const BY_KEY = new Map(INSTRUMENTS.map((i) => [i.key, i]));

/** Remove acentos, baixa caixa e troca pontuação por espaço. */
export function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/º/g, "o")
    .replace(/ª/g, "a")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text: string): string {
  return " " + normalize(text).replace(/[^a-z0-9]+/g, " ").trim() + " ";
}

const TONALITY: Record<string, string> = { bb: "Sib", eb: "Mib", f: "Fá", c: "Dó", a: "Lá", d: "Ré", g: "Sol" };
const ROMAN: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4" };

export type ParsedInstrument = {
  key: string;
  /** Rótulo em português, ex.: "Clarinete (Sib) 1" */
  label: string;
  /** Parte(s), ex.: "1", "1,2"; vazio se não houver. */
  part: string;
};

/** Reconhece o instrumento num texto livre ("001 - Clarinet in Bb 1", "Violino II", "Trompa em Fá 1,2"). */
export function parseInstrument(text: string): ParsedInstrument | null {
  const t = tokens(text);
  for (const inst of INSTRUMENTS) {
    for (const alias of inst.aliases) {
      const at = t.indexOf(` ${alias} `);
      if (at < 0) continue;
      const after = t.slice(at + alias.length + 1);
      // tonalidade: "in Bb", "em Sib", "Bb"
      let tone = "";
      const tm = after.match(/^\s*(?:in|em)?\s*(bb|eb|sib|mib|fa|f|c|do)\b/);
      let rest = after;
      if (tm) {
        const raw = tm[1];
        tone = TONALITY[raw] ?? { sib: "Sib", mib: "Mib", fa: "Fá", do: "Dó" }[raw] ?? "";
        rest = after.slice(tm[0].length);
      }
      // parte(s): "1", "1 2" (de "1,2"), "ii"
      const pm = rest.match(/^\s*((?:\d{1,2}|i{1,3}|iv)(?:\s+(?:\d{1,2}|i{1,3}|iv))*)\b/);
      const part = pm
        ? pm[1].trim().split(/\s+/).map((p) => ROMAN[p] ?? p).join(",")
        : "";
      const label = [inst.label, tone && `(${tone})`, part].filter(Boolean).join(" ");
      return { key: inst.key, label, part };
    }
  }
  return null;
}

/** "violin:2" -> { key: "violin", part: "2" } */
export function parseUserInstrument(value?: string | null): { key: string; part: string } | null {
  if (!value) return null;
  const [key, part = ""] = value.split(":");
  return BY_KEY.has(key) ? { key, part } : null;
}

export function instrumentLabel(key: string): string {
  return BY_KEY.get(key)?.label ?? key;
}

/** Texto extra indexado para o instrumento: rótulo + todos os apelidos (busca "trumpet" acha "Trompete"). */
export function instrumentSearchText(key: string | null | undefined): string {
  const inst = key ? BY_KEY.get(key) : undefined;
  return inst ? [inst.label, ...inst.aliases].join(" ") : "";
}
