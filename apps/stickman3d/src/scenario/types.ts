// Format scenario.json : la SEULE chose à écrire pour une nouvelle vidéo.
// Tous les temps sont en secondes depuis le début de la vidéo, ou calés sur un mot d'une réplique.

/** Temps : un nombre (s), ou un mot d'une réplique : { "word": "touches" } (première occurrence), avec décalage éventuel. */
export type TimeRef = number | { word: string; voice?: string; nth?: number; offset?: number };

export interface VoiceLine {
  /** identifiant du fichier public/voice/<id>.mp3 / .json (généré par scripts/voice.mjs) */
  id: string;
  /** texte exact de la réplique (sert à générer la voix ; jamais de consigne de style dedans) */
  text: string;
  /** début de la réplique (s) */
  at: number;
  volume?: number;
}

export type Facing = "camera" | "left" | "right";

export type Action =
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
  | { at: TimeRef; do: "outfit"; outfit: string };

export type Framing = "wide" | "medium" | "close" | "face";

/** Plan de caméra : la caméra va vers ce cadrage, en douceur depuis le précédent, ou en coupe franche. */
export interface CameraKey {
  at: TimeRef;
  framing: Framing;
  /** smooth (défaut) : mouvement lent ; fast : mouvement vif ; cut : coupe franche */
  ease?: "smooth" | "fast" | "cut";
  /** décalage latéral de la caméra (m), pour varier les angles */
  offsetX?: number;
}

export interface Effect {
  at: TimeRef;
  /** punch : zoom sec qui tient puis relâche ; shake : secousse ; flash : éclair blanc */
  type: "punch" | "shake" | "flash";
  dur?: number;
  amount?: number;
}

export interface Scenario {
  id: string;
  decor: string;
  /** durée totale (s) */
  duration: number;
  outfit?: string;
  voices: VoiceLine[];
  /** moment de la journée (le décor doit avoir la version demandée) */
  time?: "day" | "night";
  /** position de départ : x (m) ou un point nommé du décor (spot) */
  character: { x?: number; spot?: string; pose?: string; expression?: string; facing?: Facing };
  actions: Action[];
  camera: CameraKey[];
  effects?: Effect[];
  captions?: { y?: number; hide?: boolean };
}
