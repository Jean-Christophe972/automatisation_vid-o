import { LayerSpec } from "../../engine/scenes/types";
import { facadesLayer } from "./facades";
import { foregroundLayer } from "./foreground";
import { roadLayer, sidewalkLayer } from "./ground";
import { skyLayer } from "./sky";
import { skylineLayer } from "./skyline";

/** Rue de ville, jour : ciel, toits lointains, façades, sol (chaussée + trottoir), premier plan. */
export const STREET: LayerSpec[] = [skyLayer, skylineLayer, facadesLayer, roadLayer, sidewalkLayer, foregroundLayer];
