/* Warrior: steel helm, red cape, sword and shield. */
CH.register({
  id: "warrior", name: "Warrior", tag: "Close combat · High defense", accent: "#e0484f",
  desc: "Front-line fighter in heavy steel. Slow to fall, hard to ignore.",
  stats: { str: 5, agi: 2, int: 1, sta: 5 },
  pal: { a: "#9aa5b8", A: "#68738a", b: "#4a3a32", B: "#33271f", c: "#c2272d", C: "#8a1a22", m: "#d6dce8", M: "#8e98ad" },
  emblem: ["......##", ".....##.", "#...##..", "##.##...", ".###....", "..##....", ".#.##...", "#...#..."],
  back: [CH.cape("c", "C")],
  front: [
    CH.layer(2, [
      "......mmmmmm......",
      ".....mmmmmmmm.....",
      ".....mmMmmMmm.....",
      ".....mssssssm.....",
      ".....msessesm.....",
      ".....mssssssm....."
    ]),
    CH.layer(9, [
      "....aaaaccaaaa....",
      "...aAaaaccaaaAa...",
      "...aAaaaccaaaAa...",
      "...aAaaaccaaaAa...",
      "...aAaaaccaaaAa..."
    ]),
    CH.layer(6, [
      "..m...............",
      ".mM...............",
      ".mM...............",
      ".mM...............",
      ".mM...............",
      ".mM...............",
      ".mM...............",
      ".ggg..............",
      "..l...............",
      "..g..............."
    ]),
    CH.layer(10, [
      "..............mmmm",
      "..............mggm",
      "..............mggm",
      "..............mmmm",
      "...............MM."
    ])
  ],
  variants: [
    { id: "crimson", name: "Crimson", p: {} },
    { id: "azure", name: "Azure", p: { c: "#2f6fd0", C: "#1d468a" } },
    { id: "forest", name: "Forest", p: { c: "#3d8a46", C: "#25592c", a: "#8f9c8a", A: "#5f6e5b" } },
    { id: "gold", name: "Gold", p: { a: "#e0b64a", A: "#a67c1e", c: "#7a2a2a", C: "#4f1a1a" } },
    { id: "shadow", name: "Shadow", p: { a: "#4a4f63", A: "#2f3345", c: "#3b2a5a", C: "#241838", m: "#9aa0b8" } }
  ]
});
