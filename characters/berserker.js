/* Berserker: horned, red-bearded, fur mantle, war axe. */
CH.register({
  id: "berserker", name: "Berserker", tag: "Damage · Endurance", accent: "#ff5a3c",
  desc: "Fights on rage alone. Pain only makes the swing heavier.",
  stats: { str: 5, agi: 3, int: 1, sta: 4 },
  pal: { h: "#b8461e", H: "#7a2a10", a: "#e0a880", A: "#b07850", b: "#5a4a3a", B: "#3a2e24", c: "#c2272d", C: "#8a1a22", l: "#8a5a2e", L: "#5e3a1c", m: "#c8d0de", M: "#8e98ad", w: "#f2f2e8" },
  emblem: ["#......#", "##....##", ".##..##.", "..####..", "..####..", ".##..##.", "##....##", "#......#"],
  front: [
    CH.layer(2, [
      "...w..........w...",
      "....w........w...."
    ]),
    CH.layer(4, [
      ".....cccccccc....."
    ]),
    CH.layer(7, [
      ".....hhhhhhhh.....",
      "......hhHHhh......"
    ]),
    CH.layer(9, [
      "...llLllLllLllL...",
      "...llaaaaaaaall...",
      "...aAaacaacaaAa...",
      "...aAaacaacaaAa...",
      "...aAaacaacaaAa..."
    ]),
    CH.layer(5, [
      "...............lmm",
      "...............lmm",
      "...............lmM",
      "...............lmm",
      "................mm",
      "...............l..",
      "...............l..",
      "...............l..",
      "...............l..",
      "...............l..",
      "...............l..",
      "...............l..",
      "...............l.."
    ])
  ],
  variants: [
    { id: "bloodrage", name: "Bloodrage", p: {} },
    { id: "frostbite", name: "Frostbite", p: { h: "#8ab8e0", H: "#5a88b0", c: "#3a8ac2", C: "#245a8a", a: "#d8b8a0", A: "#a88a70" } },
    { id: "wildfire", name: "Wildfire", p: { h: "#f2a030", H: "#b86a14", c: "#ff7a1e", C: "#c0480a" } },
    { id: "ironhide", name: "Ironhide", p: { h: "#4a4a52", H: "#2a2a30", c: "#6a7a8a", C: "#44525e", b: "#44484f", B: "#2c2f35" } },
    { id: "jade", name: "Jade", p: { h: "#3a8a4a", H: "#24602e", c: "#2f9a5a", C: "#1d663a", a: "#c8986a", A: "#98684a" } }
  ]
});
