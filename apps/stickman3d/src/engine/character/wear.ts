// Accessoires qu'on enfile en cours de scène (action « wear ») : chaque entrée transforme la tenue.
import { Outfit } from "./draw";
import { CAP, GLASSES, SHIRT_TIE } from "./presets";
import { CROWN, SUIT, SUNGLASSES } from "./wardrobe";

const add = (o: Outfit, ...a: Outfit["accessories"]): Outfit => ({ ...o, accessories: [...o.accessories, ...a] });

export const WEAR: Record<string, (o: Outfit) => Outfit> = {
  couronne: (o) => add(o, CROWN),
  lunettesSoleil: (o) => add(o, SUNGLASSES),
  lunettes: (o) => add(o, GLASSES),
  casquette: (o) => add(o, CAP()),
  cravate: (o) => add(o, SHIRT_TIE()),
  costume: (o) => add({ ...o, top: "shirt", sweat: "#3c4354", sweatDark: "#2e3442", pants: "#3c4354", shoes: "#221d1c" }, SUIT("#2e3442")),
};

/** objets qu'on peut tenir en main (action « hold ») */
export const HOLD_ITEMS = ["phone", "bills", "card", "ticket", "keys", "glass", "coffee", "suitcase", "bag"] as const;
