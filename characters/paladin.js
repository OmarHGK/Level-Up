/* Paladin: white and gold plate, blue tabard, shield and sword. */
CH.register({
  id: "paladin", name: "Paladin", tag: "Defense · Support", accent: "#f2c14e",
  desc: "Holy knight who guards the party. Shield up, faith unbroken.",
  stats: { str: 4, agi: 1, int: 3, sta: 5 },
  pal: { a: "#dfe6f2", A: "#9aa8c4", b: "#6a7a9a", B: "#48566e", c: "#2f6fd0", C: "#1d468a", m: "#e8ecf4", M: "#9aa8c4", g: "#f2c14e", G: "#b98a1e" },
  emblem: ["...##...", "...##...", "########", "########", "...##...", "...##...", "...##...", "...##..."],
  front: [
    CH.layer(1, [
      "........cc........",
      "......mmccmm......",
      ".....mmmmmmmm.....",
      ".....mmMmmMmm.....",
      ".....mssssssm.....",
      ".....msessesm.....",
      ".....mssssssm.....",
      "......mMSSMm......"
    ]),
    CH.layer(9, [
      "....aaaaccaaaa....",
      "...aAaaaggaaaAa...",
      "...aAaaaggaaaAa...",
      "...aAaggggggaAa...",
      "...aAaaaccaaaAa..."
    ]),
    CH.layer(15, [
      ".....bccccccb.....",
      ".....bccccccb.....",
      ".....bccccccb.....",
      ".....bcgggGcb....."
    ]),
    CH.layer(10, [
      "mmmm..............",
      "mggm..............",
      "mggm..............",
      "mmmm..............",
      ".MM..............."
    ]),
    CH.layer(5, [
      "...............m..",
      "...............m..",
      "...............m..",
      "...............m..",
      "...............m..",
      "...............m..",
      "...............m..",
      "...............m..",
      "..............ggg.",
      "...............l.."
    ])
  ],
  variants: [
    { id: "holy", name: "Holy", p: {} },
    { id: "sun", name: "Sun", p: { a: "#f0d890", A: "#c0a050", c: "#d0762a", C: "#8a4a14" } },
    { id: "emerald", name: "Emerald", p: { c: "#2f9a5a", C: "#1d663a" } },
    { id: "dawn", name: "Dawn", p: { c: "#c24a8a", C: "#8a2a5e", a: "#f2e6ee", A: "#c0a0b4" } },
    { id: "obsidian", name: "Obsidian", p: { a: "#3a3e52", A: "#242738", c: "#7a2a35", C: "#4f1822", m: "#8a90a8", M: "#5a6078" } }
  ]
});
