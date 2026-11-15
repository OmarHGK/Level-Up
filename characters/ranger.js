/* Ranger: green hood, cloak, bow and quiver. */
CH.register({
  id: "ranger", name: "Ranger", tag: "Ranged · Mobility", accent: "#4ad26a",
  desc: "Scout of the wild wood. Quick on her feet, deadly at distance.",
  stats: { str: 3, agi: 5, int: 2, sta: 3 },
  pal: { a: "#4a8a3a", A: "#2f5e28", b: "#6b4a2a", B: "#4a3320", c: "#3d7a3a", C: "#2a5a2a", l: "#8a5a2e", L: "#5e3a1c", m: "#d0d6e0", w: "#f2f2e8" },
  emblem: ["..#.....", "..##....", "..#.#...", "..#..#..", "#######.", "..#..#..", "..#.#...", "..##...."],
  back: [CH.cape("c", "C")],
  front: [
    CH.layer(2, [
      "......aaaaaa......",
      ".....aaaaaaaa.....",
      ".....aaAaaAaa.....",
      ".....aAssssAa.....",
      ".....asessesa.....",
      ".....aAssssAa.....",
      "......aaSSaa......"
    ]),
    CH.layer(10, [
      "...aAlaaaaaaaAa...",
      "...aAalaaaaaaAa...",
      "...aAaalaaaaaAa...",
      "...aAaaalaaaaAa..."
    ]),
    CH.layer(7, [
      "..............mm..",
      "..............ll..",
      "..............ll..",
      "..............ll..",
      "..............ll..",
      "..............ll..",
      "..............ll.."
    ]),
    CH.layer(5, [
      ".ll...............",
      ".lw...............",
      ".lw...............",
      ".lw...............",
      ".lw...............",
      ".lw...............",
      ".lw...............",
      ".lw...............",
      ".ll..............."
    ])
  ],
  variants: [
    { id: "forest", name: "Forest", p: {} },
    { id: "dusk", name: "Dusk", p: { a: "#5a4a8a", A: "#3a2f5e", c: "#4a3a7a", C: "#2f2458" } },
    { id: "autumn", name: "Autumn", p: { a: "#b8662a", A: "#8a4418", c: "#9a4a1e", C: "#6a3010" } },
    { id: "frost", name: "Frost", p: { a: "#5a8ab8", A: "#3a5e88", c: "#7aa6d0", C: "#4a76a0", l: "#6a7a8a", L: "#44525e" } },
    { id: "verdant", name: "Verdant", p: { a: "#2f9a5a", A: "#1d663a", h: "#d8c070", H: "#a89040" } }
  ]
});
