Décor voiture mis de côté le 02/12 (rendu jugé pas assez réussi : siège et habitacle peu crédibles).
Le code reste ici pour une reprise ; il n'est plus enregistré dans src/scenario/decors.ts.

Entrée retirée de DECORS :

```ts
  voiture: {
    layers: VOITURE,
    modes: ["day", "night"],
    light: {
      // jour : lumière du pare-brise, devant lui (à gauche) ; pas de sol visible, donc pas d'ombre portée
      day: { from: "left", warm: "#fff1d6", cool: "#b9bde0", shadowDir: [0.2, 0.98], shadowStrength: 0 },
      // nuit : lueur bleue du tableau de bord, réverbères qui passent
      night: { from: "left", warm: "#9fb8ff", cool: "#3f3f86", ambient: "#a9b0e0", shadowDir: [0.2, 0.98], shadowStrength: 0 },
    },
    clear: { day: "#bfe0ee", night: "#161a3e" },
    laneZ: -4.6,
    spots: { conducteur: [0.0, -4.6] },
    charX: [-1.0, 1.0],
    camX: [-0.5, 0.5],
    framingDist: { wide: 3.0, medium: 2.3, close: 1.8, face: 1.35 },
    aimDy: -0.32,
    wide: { y: 1.05, tilt: -5 },
  },
```
