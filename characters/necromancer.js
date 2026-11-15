/* Necromancer: violet hooded robe, bone details, skull staff. */
CH.register({
  id: "necromancer", name: "Necromancer", tag: "Summons · Curse", accent: "#7cff7c",
  desc: "Speaks with the dead and bends them to a will. Fights through others.",
  stats: { str: 1, agi: 2, int: 5, sta: 2 },
  pal: { s: "#cfd6e4", S: "#9aa4bc", e: "#7cff7c", a: "#5a3a8a", A: "#3a2460", c: "#2e2048", C: "#1c1230", g: "#7cff7c", G: "#3aa84a", w: "#f2f2e8", k: "#14101c" },
  emblem: [".######.", "########", "##.##.##", "########", ".######.", "..####..", "..#..#..", "..####.."],
  back: [CH.cape("c", "C")],
  front: [
    CH.layer(2, [
      "......aaaaaa......",
      ".....aaaaaaaa.....",
      ".....aaAAAAaa.....",
      ".....aAssssAa.....",
      ".....asessesa.....",
      ".....aAssssAa.....",
      "......aaSSaa......"
    ]),
    CH.layer(10, [
      "...aAaawwwwaaAa...",
      "...aAaaawwaaaAa...",
      "...aAaawwwwaaAa..."
    ]),
    CH.layer(15, [
      "....aaaaaaaaaa....",
      "....aAaaaaaaAa....",
      "....aAaaaaaaAa....",
      "...aAaaaaaaaaAa...",
      "...aaaaaaaaaaaa...",
      "...GgGgGgGgGgGg..."
    ]),
    CH.layer(2, [
      "..............www.",
      "..............wgw.",
      "..............www."
    ]),
    CH.layer(5, Array(16).fill("...............l.."))
  ],
  variants: [
    { id: "grave", name: "Grave", p: {} },
    { id: "plague", name: "Plague", p: { a: "#5a7a2a", A: "#3a5018", c: "#2a3a14", C: "#18240a", g: "#d0e83c", G: "#8aa020", e: "#d0e83c" } },
    { id: "blood", name: "Blood", p: { a: "#8a2a3a", A: "#5a1a26", c: "#3a1220", C: "#220a14", g: "#ff5a5a", G: "#b02a2a", e: "#ff5a5a" } },
    { id: "frost", name: "Frost", p: { a: "#3a5a8a", A: "#24385e", c: "#1c2a48", C: "#101a2e", g: "#7ad8ff", G: "#2a88b8", e: "#7ad8ff", s: "#e0ecf8" } },
    { id: "witch", name: "Witch", p: { a: "#7a2a8a", A: "#4f1a5a", c: "#341040", C: "#1e0828", g: "#ff7ae0", G: "#b83a98", e: "#ff7ae0", h: "#e8e8f0" } }
  ]
});
