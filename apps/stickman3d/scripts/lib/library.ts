// Point d'entrée Node de la bibliothèque (regroupé par esbuild dans scripts/.build/library.mjs) :
// le générateur d'histoires y lit le catalogue exact (décors, poses, objets…) et le validateur du moteur.
import { EXPRESSIONS, OUTFITS, POSES } from "../../src/engine/character/presets";
import { CAST } from "../../src/engine/character/cast";
import { HOLD_ITEMS, WEAR } from "../../src/engine/character/wear";
import { DECORS } from "../../src/scenario/decors";
export { validateScenario } from "../../src/scenario/validate";
export { resolveTime } from "../../src/scenario/plan";

export const catalog = () => ({
  decors: Object.fromEntries(
    Object.entries(DECORS).map(([k, d]) => [
      k,
      {
        modes: d.modes,
        spots: Object.keys(d.spots),
        extras: Object.fromEntries(Object.entries(d.extras ?? {}).map(([m, xs]) => [m, (xs ?? []).map((x) => x.cast)])),
      },
    ]),
  ),
  poses: Object.keys(POSES),
  expressions: Object.keys(EXPRESSIONS),
  cast: Object.keys(CAST),
  heroOutfits: Object.keys(OUTFITS),
  hold: [...HOLD_ITEMS],
  wear: Object.keys(WEAR),
});
