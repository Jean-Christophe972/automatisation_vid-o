// Générateur d'histoires « Et si demain… » : Claude écrit l'histoire puis la met en scène avec la bibliothèque existante.
//   STORY_SOURCE=api node scripts/gen_story.mjs [--sujet "tu pouvais lire dans les pensées"] [--make]
// DÉSACTIVÉ par défaut (STORY_SOURCE=queue) : les histoires sont écrites à l'avance dans stories/queue/ (voir scripts/queue.mjs).
// Avec STORY_SOURCE=api, l'histoire générée est déposée dans la file, au même format, et la suite de la chaîne ne change pas.
// 1) Scénariste : 5 pitchs notés (hook, potentiel de drama), choix du meilleur, histoire orale en 2 parties
//    (cliffhanger, rappel ≤ 5 s, retournement, question au public) → stories/<slug>/histoire.json
// 2) Réalisateur : découpage en scènes au format scenario.json (catalogue lu dans le code du moteur)
//    → stories/queue/<NNN>-<id>.json (format de la file, stories/README.md) ; brouillons dans renders/stickman3d/gen/<id>/
// 3) Vérification sans dépense (validateur du moteur + règles de structure + durée estimée) ; en cas d'erreur,
//    les messages sont renvoyés à Claude, qui corrige (3 tours max). Aucune retouche manuelle.
// 4) --make : enchaîne voix + rendu + assemblage (scripts/queue.mjs make).
// Modèle : LLM_MODEL dans .env (défaut claude-opus-5-5). Clé : ANTHROPIC_API_KEY dans .env.
import Anthropic from "@anthropic-ai/sdk";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv, ROOT } from "./env.mjs";
import { loadLibrary } from "./lib/library.mjs";
import { checkStory, END_TEXT, normalize, PART_MAX, PART_MIN, VOICE_OF } from "./lib/check.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : null;
};
const env = loadEnv();
if ((process.env.STORY_SOURCE || env.STORY_SOURCE || "queue").toLowerCase() !== "api") {
  console.error("Génération par API désactivée (STORY_SOURCE=queue) : les histoires viennent de stories/queue/. Mettre STORY_SOURCE=api pour l'activer.");
  process.exit(4);
}
const apiKey = process.env.ANTHROPIC_API_KEY || env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.error("ANTHROPIC_API_KEY absente : l'ajouter au .env à la racine du repo (jamais dans le code).");
  process.exit(1);
}
const MODEL = process.env.LLM_MODEL || env.LLM_MODEL || "claude-opus-5-5";
const PRICE = { "claude-opus-5-5": [4, 20], "claude-sonnet-5-5": [2, 10], "claude-haiku-5-5": [0.1, 0.5] }[MODEL] ?? [4, 20];
const client = new Anthropic({ apiKey });
const lib = await loadLibrary();
const cat = lib.catalog();
const usage = { in: 0, out: 0, cacheR: 0, cacheW: 0 };

// ---------- appel au modèle ----------
const ask = async (system, messages, label) => {
  process.stdout.write(`${label}… `);
  const t0 = Date.now();
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "high" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages,
  });
  const msg = await stream.finalMessage();
  usage.in += msg.usage.input_tokens;
  usage.out += msg.usage.output_tokens;
  usage.cacheR += msg.usage.cache_read_input_tokens ?? 0;
  usage.cacheW += msg.usage.cache_creation_input_tokens ?? 0;
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s, ${msg.usage.output_tokens} jetons`);
  if (msg.stop_reason === "refusal") throw new Error(`refus du modèle (${msg.stop_details?.category ?? "?"})`);
  if (msg.stop_reason === "max_tokens") throw new Error("réponse coupée (max_tokens)");
  return msg;
};
const textOf = (msg) => msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
/** extrait le dernier bloc JSON de la réponse (```json … ``` ou objet brut) */
const jsonOf = (text) => {
  const fenced = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  const raw = fenced.length ? fenced[fenced.length - 1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(raw);
};

// ---------- contexte commun ----------
const loto = (f) => JSON.stringify(JSON.parse(readFileSync(path.join(app, "stories/loto", f), "utf8")));
const QUEUE = path.join(ROOT, "stories/queue");
const jsons = (d) => (existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => path.join(d, f)) : []);
const titles = [
  ...readdirSync(path.join(app, "stories")).map((d) => path.join(app, "stories", d, "story.json")).filter(existsSync),
  ...jsons(QUEUE),
  ...jsons(path.join(ROOT, "stories/done")),
].map((f) => JSON.parse(readFileSync(f, "utf8")).title).filter(Boolean);
const speakers = Object.keys(VOICE_OF).filter((c) => c !== "heros");
const usable = Object.fromEntries(Object.entries(cat.decors).filter(([k]) => k !== "voiture"));

const BIBLE = `Tu écris pour le compte TikTok / YouTube Shorts « Et si demain… » : des histoires courtes, en français, racontées au « tu »,
avec un héros récurrent auquel on s'identifie : Kévin, un stickman ordinaire, un peu fauché. Sa manie : il se mord la lèvre et dit « tranquille »
juste avant que tout dérape. Dans chaque histoire, quand le rêve commence (avant les ennuis), Kévin dit sa phrase signature,
mot pour mot : « Tranquille. Qu'est-ce qui pourrait mal tourner ? » Le narrateur peut l'appeler Kévin ; l'accroche reste au « tu ». Chaque histoire est un rêve qui tourne au cauchemar,
avec de l'humour et des situations du quotidien. On peut s'inspirer de concepts connus (roi Midas…), avec notre touche.

Structure obligatoire, 2 parties de 45 à 60 secondes chacune (environ 800 à 1 000 caractères de texte parlé par partie), rythme rapide, aucun passage lent :
Partie 1 : une phrase choc qui jette direct dans l'enjeu dans les 2 premières secondes → le rêve et l'euphorie → les premiers problèmes, de plus en plus graves
→ un cliffhanger fort (on coupe au pire moment, une décision en suspens).
Partie 2 : rappel express de la partie 1 (une phrase, 5 s max) → le drama monte → retournement final (surprenant mais logique)
→ question au public pour lancer les commentaires (« Et toi, tu aurais fait quoi ? » ou une variante liée à l'histoire).

Contraintes de production (la vidéo est fabriquée automatiquement avec une bibliothèque fixe, rien d'autre n'existe) :
- Décors disponibles : ${Object.entries(usable).map(([k, d]) => `${k} (${d.modes.join("/")})`).join(", ")}.
  street = rue de ville ; salon et chambre = chez le héros ; openspace = bureau ; banque ; tabac (buraliste) ; luxe = magasin de luxe ;
  penthouse = appartement de luxe ; plage (night = coucher de soleil) ; boite = boîte de nuit (night = fête) ; cafe = terrasse de café.
  Pas de voiture, pas d'autre lieu.
- Personnages : le héros (main) ; ${cat.cast.filter((c) => c !== "heros").join(", ")}.
  Seuls peuvent PARLER : le narrateur, le héros, et ${speakers.join(", ")}. crush, parent et les figurants ne parlent pas (ils réagissent).
- Objets tenus : ${cat.hold.join(", ")}. Accessoires portés : ${cat.wear.join(", ")}.
- Effets : pluie de billets, confettis, étincelles de choc, bulle de pensée (argent, coeur, question, idée), symboles au-dessus de la tête,
  lignes de vitesse, flash, zoom sec, tremblement.
- Le narrateur (voix du conteur, au « tu ») porte l'essentiel ; les dialogues sont courts et percutants.
- Écris les nombres en lettres, n'utilise ni émojis ni didascalies dans le texte parlé (tout est lu à voix haute).
${titles.length ? `Histoires déjà faites (ne pas refaire le même sujet) : ${titles.join(" ; ")}.` : ""}`;

// ---------- 1) scénariste ----------
const sujet = arg("sujet");
const writerMsg = `${sujet ? `Sujet imposé : « Et si demain… ${sujet} ».` : "Propose d'abord 5 pitchs « Et si demain… » différents, note chacun sur 10 pour la force du hook et sur 10 pour le potentiel de drama, puis choisis le meilleur."}
Écris ensuite l'histoire complète, scène par scène, en respectant la structure et les contraintes de production.
Chaque scène se passe dans UN décor (avec day ou night) et dure 3 à 8 secondes ; prévois 8 à 11 scènes par partie.

Réponds par un seul bloc \`\`\`json avec cette forme :
{ "pitchs": [{ "titre": "...", "hook": 0, "drama": 0 }],
  "slug": "identifiant-court-sans-accents", "titre": "Et si demain… ?",
  "caption": "texte de publication court, avec une question au public et 3 à 5 hashtags",
  "partie1": [{ "decor": "...", "time": "day|night", "personnages": ["ami", ...], "action": "ce qu'on voit",
                "repliques": [{ "qui": "narrateur|main|<personnage>", "texte": "..." }] }],
  "partie2": [ ...même forme... ] }`;
const w = await ask(BIBLE, [{ role: "user", content: writerMsg }], "Scénariste");
const histoire = jsonOf(textOf(w));
const id = (histoire.slug || "histoire").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
const slug = id.replace(/-/g, "_"); // préfixe des ids de réplique (comme scripts/queue.mjs)
const dir = path.join(ROOT, "renders/stickman3d/gen", id);
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, "histoire.json"), JSON.stringify(histoire, null, 1));
console.log(`→ « ${histoire.titre} » (${slug})`);

// ---------- 2) réalisateur ----------
const types = readFileSync(path.join(app, "src/scenario/types.ts"), "utf8");
const DIRECTOR = `${BIBLE}

Tu es maintenant le réalisateur : tu transformes l'histoire en scènes au format scenario.json du moteur, sans rien inventer hors bibliothèque.

Format (TypeScript, fait foi ; dans le JSON, "duration" vaut toujours "auto") :
\`\`\`ts
${types}
\`\`\`

Catalogue exact (toute autre valeur est refusée) :
${JSON.stringify({ ...cat, decors: usable, poses: cat.poses.filter((p) => p !== "conduire") })}
Notes sur le catalogue :
- "extras" = figurants posés automatiquement par le décor (ex. le guichetier à la banque le jour, le buraliste au tabac). Pour faire parler
  quelqu'un, ajoute-le dans "others" (avec "noExtras": true si un figurant du même rôle ferait doublon).
- Points du café : chaiseGauche (pose assisTable) et chaiseDroite (pose assisTable, mirror: true) ; salon : canape (pose assisFace) ;
  chambre : lit (pose dormir).
- outfit d'un personnage de "others" = un nom de "cast". Le héros garde sa tenue ; accessoires avec l'action "wear".
- Voix : "who": "narrateur" pour le conteur (aucune bouche ne bouge), "main" ou rien pour le héros, sinon l'id d'un "others".
  Ne mets jamais le champ "voice" (ajouté automatiquement). Ids de réplique uniques dans toute l'histoire (ex. "p1_03a").
- Temps : un nombre de secondes ou { "word": "<mot exact de la réplique>", "voice": "<id>" } ; le mot doit apparaître tel quel dans le texte
  (un mot avec apostrophe se cite entier : "l'argent"). Les répliques s'enchaînent avec "after" (et "gap").

Règles de mise en scène :
- Partie 1, première scène : l'accroche, avec "hook": true. Sa première réplique (à "at": 0.15, 3 à 5 s) jette directement dans
  l'enjeu, sans mise en place ; sous-titrée comme le reste. La caméra bouge dès la première image (2e plan en "smooth" ou "fast",
  autre cadrage, avant 2,5 s) et un "punch" tombe sur le mot choc.
- Dernière scène de la partie 1 : "endText": "${END_TEXT}". Partie 2, première scène : le rappel (une réplique ≤ 5 s).
- Dernière scène de la partie 2 : la question au public, regard caméra (look [0, 0]).
- Changer de cadrage toutes les 2 à 3 s (jamais plus de 4 s sur le même plan) : coupes ("ease": "cut") sur les changements d'idée,
  "punch" sur le mot fort, "with" pour un plan à deux pendant un dialogue, "who" pour cadrer un autre personnage.
- Des gestes et des expressions sur les mots importants (pose avec "spring": true, react, expression), des effets sur les moments forts.
- Entrées et sorties de champ : spots horsChampGauche / horsChampDroite et action walk.
- "tail" : 0.4 à 1.0 s en général, 1.5 à 2 s sur la dernière scène d'une partie.
- Durée de chaque partie : ${PART_MIN} à ${PART_MAX} s, soit environ 17 caractères de texte parlé par seconde.

Exemples réels validés (histoire « loto », à ne pas copier) :
${["p1_01.json", "p1_08.json", "p2_03.json"].map((f) => loto(f)).join("\n")}

Réponds par un seul bloc \`\`\`json : { "partie1": { "scenes": [ ... ] }, "partie2": { "scenes": [ ... ] } }
Ids de scène : "p1_01", "p1_02"… puis "p2_01"…`;

const conv = [{ role: "user", content: `Voici l'histoire à mettre en scène, telle quelle (garde le texte des répliques) :\n${JSON.stringify(histoire)}` }];
let story;
let result;
for (let round = 1; round <= 4; round++) {
  const m = await ask(DIRECTOR, conv, round === 1 ? "Réalisateur" : `Correction ${round - 1}`);
  conv.push({ role: "assistant", content: m.content });
  let reply;
  try {
    reply = jsonOf(textOf(m));
  } catch (e) {
    conv.push({ role: "user", content: `Ta réponse n'est pas un JSON valide (${e.message}). Renvoie le bloc complet.` });
    continue;
  }
  if (round === 1 || reply.partie1) story = reply;
  else
    for (const fix of reply.corrections ?? [])
      for (const part of ["partie1", "partie2"]) {
        const k = story[part].scenes.findIndex((s) => s.id === fix.id);
        if (k >= 0) story[part].scenes[k] = fix;
      }
  normalize(story, slug);
  result = checkStory(story, lib);
  console.log(`  estimé : partie 1 ${result.estimate.partie1?.toFixed(1)} s, partie 2 ${result.estimate.partie2?.toFixed(1)} s ; ${result.errors.length} erreur(s)`);
  if (!result.errors.length) break;
  result.errors.slice(0, 12).forEach((e) => console.log(`   - ${e}`));
  if (round === 4) break;
  conv.push({
    role: "user",
    content: `Le vérificateur du moteur a trouvé ces problèmes :\n- ${result.errors.join("\n- ")}\n\nCorrige-les. Renvoie un bloc \`\`\`json { "corrections": [ <scène complète corrigée>, ... ] } avec seulement les scènes modifiées (même id) ; si tu dois ajouter, retirer ou réordonner des scènes, renvoie plutôt l'histoire entière { "partie1": …, "partie2": … }.`,
  });
}

const oral = (scenes) => (scenes ?? []).flatMap((s) => (s.repliques ?? []).map((r) => r.texte)).join(" ");
const entry = {
  id,
  title: histoire.titre,
  caption: histoire.caption ?? `${histoire.titre} Et toi, tu aurais fait quoi ? #etsidemain #histoire`,
  music: { src: "music/ascenseur.m4a", volume: 0.06 },
  histoire: { partie1: oral(histoire.partie1), partie2: oral(histoire.partie2) },
  parts: { 1: story.partie1, 2: story.partie2 },
};
writeFileSync(path.join(dir, "story.json"), JSON.stringify(entry, null, 1));
const cost = ((usage.in + usage.cacheW * 1.25 + usage.cacheR * 0.1) * PRICE[0] + usage.out * PRICE[1]) / 1e6;
console.log(`coût LLM (${MODEL}) : ~${cost.toFixed(2)} $ (${usage.in + usage.cacheR + usage.cacheW} jetons lus, ${usage.out} écrits)`);
if (result.errors.length) {
  console.error(`Brouillon dans ${path.relative(ROOT, dir)} mais encore ${result.errors.length} erreur(s) : pas déposé dans la file.`);
  process.exit(2);
}
mkdirSync(QUEUE, { recursive: true });
const num = Math.max(0, ...[...jsons(QUEUE), ...jsons(path.join(ROOT, "stories/done"))].map((f) => parseInt(path.basename(f)) || 0)) + 1;
const file = path.join(QUEUE, `${String(num).padStart(3, "0")}-${id}.json`);
writeFileSync(file, `${JSON.stringify(entry, null, 1)}\n`);
console.log(`Histoire déposée dans la file : ${path.relative(ROOT, file)}`);
if (process.argv.includes("--make")) execFileSync(process.execPath, [path.join(here, "queue.mjs"), "make", file], { stdio: "inherit", cwd: app });
