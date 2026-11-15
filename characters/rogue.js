/* Rogue: masked hood, bandolier, twin daggers. */
CH.register({
  id: "rogue", name: "Rogue", tag: "Stealth · Critical", accent: "#b06aff",
  desc: "Moves unseen, strikes twice. Every hit has a chance to hurt more.",
  stats: { str: 2, agi: 5, int: 3, sta: 2 },
  pal: { a: "#4a4f66", A: "#2f3345", b: "#2a2e3e", B: "#1c1f2c", c: "#5a3a7a", C: "#3a2450", l: "#8a5a2e", L: "#5e3a1c", m: "#d6dce8", M: "#8e98ad" },
  emblem: ["#......#", ".#....#.", "..#..#..", "...##...", "...##...", "..#..#..", ".#.##.#.", "#..##..#"],
  back: [CH.cape("c", "C")],
  front: [
    CH.layer(2, [
      "......aaaaaa......",
      ".....aaaaaaaa.....",
      ".....aaAaaAaa.....",
      ".....aAssssAa.....",
      ".....asessesa.....",
      ".....aAAAAAAa.....",
      "......aaAAaa......"
    ]),
    CH.layer(10, [
      "..mAlaaaaaaaAa....",
      "..mAalaaaaaaAam...",
      "..MAaalaaaaaAaM...",
      ".ggAaaalaaaaAagg.."
    ]),
    CH.layer(14, [
      "..l............l.."
    ])
  ],
  variants: [
    { id: "shadow", name: "Shadow", p: {} },
    { id: "crimson", name: "Crimson", p: { a: "#7a2a35", A: "#4f1822", c: "#3a1a22", C: "#240e14" } },
    { id: "viper", name: "Viper", p: { a: "#2f6a4a", A: "#1d4430", c: "#244a38", C: "#163022" } },
    { id: "nightingale", name: "Nightingale", p: { a: "#2a4a8a", A: "#1a3060", c: "#1a2a50", C: "#101a34" } },
    { id: "ghost", name: "Ghost", p: { a: "#b8bccc", A: "#8a8ea4", c: "#6a6e84", C: "#464a5c", b: "#5a5e72", B: "#3a3e50" } }
  ]
});
