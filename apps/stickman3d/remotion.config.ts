import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setCodec("h264");

// macOS : Chrome Headless Shell plante (« icudtl.dat not found », « Target closed ») quand ses
// fichiers sont dans un dossier protégé comme le Bureau : son processus GPU n'a pas le droit de les
// lire. En local, on utilise donc un navigateur rangé hors du Bureau : REMOTION_BROWSER_EXECUTABLE,
// sinon ~/.cache/remotion/. Sur Railway (Linux), aucun des deux n'existe et Remotion gère le sien.
const browser = [
  process.env.REMOTION_BROWSER_EXECUTABLE,
  join(homedir(), ".cache/remotion/chrome-headless-shell-mac-arm64/chrome-headless-shell"),
].find((p) => p && existsSync(p));
if (browser) {
  Config.setBrowserExecutable(browser);
}
