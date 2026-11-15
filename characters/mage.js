/* Mage: pointed hat, long robe, orb staff. */
CH.register({
  id: "mage", name: "Mage", tag: "Magic · Ranged", accent: "#7a8cff",
  desc: "Scholar of the arcane. Fragile, but nothing hits harder from afar.",
  stats: { str: 1, agi: 2, int: 5, sta: 2 },
  pal: { h: "#8a5a3a", H: "#5e3a22", a: "#5a6fd6", A: "#3b4aa0", g: "#f2c14e", G: "#b98a1e", w: "#ffffff" },
  emblem: ["...##...", "..####..", ".######.", "########", "..####..", "...##...", "..#..#..", ".#....#."],
  front: [
    CH.layer(0, [
      "........aa........",
      ".......aaaa.......",
      "....aaaaaaaaaa....",
      ".....gggggggg....."
    ]),
    CH.layer(9, [
      "....aaaaggaaaa....",
      "...aAaaaaaaaaAa...",
      "...aAaaaaaaaaAa...",
      "...aAaaaaaaaaAa...",
      "...aAaaaaaaaaAa..."
    ]),
    CH.layer(15, [
      "....aaaaggaaaa....",
      "....aAaaggaaAa....",
      "....aAaaggaaAa....",
      "...aAaaaggaaaAa...",
      "...aaaaaggaaaaa...",
      "...AAAAAAAAAAAA..."
    ]),
    CH.layer(2, [
      "..............gw..",
      "..............Gg.."
    ]),
    CH.layer(4, Array(16).fill("...............l.."))
  ],
  variants: [
    { id: "azure", name: "Azure", p: {} },
    { id: "crimson", name: "Crimson", p: { a: "#c24a4a", A: "#8a2a2a" } },
    { id: "verdant", name: "Verdant", p: { a: "#3d9a5a", A: "#27663a" } },
    { id: "violet", name: "Violet", p: { a: "#8a4ac2", A: "#5a2a8a", h: "#d0d0e0", H: "#9a9ab0" } },
    { id: "starlight", name: "Starlight", p: { a: "#2a2f5a", A: "#171a38", g: "#fff0a0", G: "#d0b040", h: "#e8e8f8", H: "#b0b0d0" } }
  ]
});
