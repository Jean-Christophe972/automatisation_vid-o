// Format scenario.json : la SEULE chose à écrire pour une nouvelle vidéo.
// Tous les temps sont en secondes depuis le début de la vidéo, ou calés sur un mot d'une réplique.

/** Temps : un nombre (s), ou un mot d'une réplique : { "word": "touches" } (première occurrence), avec décalage éventuel. */
export type TimeRef = number | { word: string; voice?: string; nth?: number; offset?: number };

export interface VoiceLine {
  /** identifiant du fichier public/voice/<id>.mp3 / .json (généré par scripts/voice.mjs) */
  id: string;
  /** texte exact de la réplique (sert à générer la voix ; jamais de consigne de style dedans) */
  text: string;
  /** début de la réplique (s) ; ou bien « after » */
  at: number;
  /** démarre après la fin de cette réplique (id), avec un silence « gap » (s, défaut 0,3) */
  after?: string;
  gap?: number;
  volume?: number;
  /** qui parle (synchro des lèvres) : "main" (défaut), l'id d'un autre personnage, ou "narrateur" (voix off, aucune bouche ne bouge) */
  who?: string;
  /** voix ElevenLabs (identifiant) ; défaut : la voix du compte (Hugo) */
  voice?: string;
  /** réglages de voix (config/voice.json) : "normal" (défaut) ou "hook" (plus énergique, pour la phrase d'accroche) */
  profile?: string;
}

export type Facing = "camera" | "left" | "right";

export type Action = (
  /** marche jusqu'à x (m), pieds verrouillés ; s'arrête de lui-même en fin de trajet */
  | { at: TimeRef; do: "walk"; to: number | string; speed?: number }
  /** se tourne (camera = face à nous ; left/right = de trois quarts) */
  | { at: TimeRef; do: "turn"; to: Facing; dur?: number }
  /** prend une pose de la bibliothèque ; spring = arrivée en ressort (gestes vifs) */
  | { at: TimeRef; do: "pose"; pose: string; dur?: number; spring?: boolean; mirror?: boolean }
  | { at: TimeRef; do: "expression"; expression: string; dur?: number }
  /** réaction du corps : surprise (tassement, petit saut étiré), jump (saut de joie), flinch (recul) */
  | { at: TimeRef; do: "react"; kind: "surprise" | "jump" | "flinch" }
  /** petit coup de doigt (bras qui pointe) */
  | { at: TimeRef; do: "jab" }
  | { at: TimeRef; do: "blink" }
  /** direction du regard, x et y entre -1 et 1 */
  | { at: TimeRef; do: "look"; look: [number, number]; dur?: number }
  /** change de tenue (calques) */
  | { at: TimeRef; do: "outfit"; outfit: string }
  /** prend un objet dans une main (left/right = côté de l'écran) ; item null = main vide */
  | { at: TimeRef; do: "hold"; hand: "left" | "right"; item: string | null }
  /** enfile un accessoire (couronne, lunettesSoleil, lunettes, casquette, cravate, costume) ; item null = les retire tous */
  | { at: TimeRef; do: "wear"; item: string | null }
) & {
  /** personnage concerné : "main" (défaut) ou l'id d'un personnage de « others » */
  who?: string;
};

export type Framing = "wide" | "medium" | "close" | "face";

/** Plan de caméra : la caméra va vers ce cadrage, en douceur depuis le précédent, ou en coupe franche. */
export interface CameraKey {
  at: TimeRef;
  framing: Framing;
  /** smooth (défaut) : mouvement lent ; fast : mouvement vif ; cut : coupe franche */
  ease?: "smooth" | "fast" | "cut";
  /** décalage latéral de la caméra (m), pour varier les angles */
  offsetX?: number;
  /** personnage suivi par ce cadrage (défaut : main) */
  who?: string;
  /** plan à deux : la caméra vise entre « who » et ce personnage */
  with?: string;
}

export interface Effect {
  at: TimeRef;
  /**
   * punch : zoom sec qui tient puis relâche ; shake : secousse ; flash : éclair blanc ;
   * money : pluie de billets ; confetti ; sparks : étincelles de choc autour de la tête ;
   * thought : bulle de pensée (item : argent, coeur, question, idee) ; speedlines : lignes de vitesse ;
   * symbol : petit symbole au-dessus de la tête (item : exclamation, question, coeur, colere, idee)
   */
  type: "punch" | "shake" | "flash" | "money" | "confetti" | "sparks" | "thought" | "speedlines" | "symbol";
  dur?: number;
  amount?: number;
  item?: string;
  /** personnage concerné (effets placés sur la tête) */
  who?: string;
}

/** autre personnage animé de la scène (même format que character, avec un id et un personnage de la distribution) */
export interface Actor {
  id: string;
  /** personnage de la distribution (crush, ami, patron…) ou tenue */
  outfit: string;
  x?: number;
  spot?: string;
  pose?: string;
  expression?: string;
  facing?: Facing;
  /** pose de départ inversée (assis face à quelqu'un, au volant vers la gauche…) */
  mirror?: boolean;
}

export interface Scenario {
  id: string;
  decor: string;
  /** durée totale (s) ; "auto" dans le JSON = fin de la dernière réplique + tail */
  duration: number;
  outfit?: string;
  voices: VoiceLine[];
  /** moment de la journée (le décor doit avoir la version demandée) */
  time?: "day" | "night" | "rain";
  /** position de départ : x (m) ou un point nommé du décor (spot) */
  character: { x?: number; spot?: string; pose?: string; expression?: string; facing?: Facing; mirror?: boolean };
  /** autres personnages animés (dialogues) */
  others?: Actor[];
  actions: Action[];
  camera: CameraKey[];
  effects?: Effect[];
  captions?: { y?: number; hide?: boolean };
  /**
   * scène d'accroche : la PREMIÈRE réplique s'affiche en très gros à l'écran dès la première image (lisible sans le son),
   * le mot prononcé passe en jaune ; les sous-titres normaux sont masqués pendant cette réplique.
   */
  hook?: boolean;
  /** effets sonores (fichiers de public/, ex. sfx/whoosh.mp3), calés sur un temps ou un mot */
  sfx?: { at: TimeRef; src: string; volume?: number }[];
  /** texte de fin à l'écran pendant la dernière seconde et demie (ex. « Partie 2 → ») */
  endText?: string;
  /** retire les figurants fixes du décor (quand un personnage animé les remplace pour parler) */
  noExtras?: boolean;
  /** marge après la dernière réplique quand duration vaut "auto" (s) */
  tail?: number;
  /** musique de fond très discrète : fichier de public/, volume (défaut 0,06), position de départ dans le morceau (s), fondus */
  music?: { src: string; volume?: number; start?: number; fadeIn?: boolean; fadeOut?: boolean };
}
