/* Monk: bare chest, red sash, topknot, bare feet. */
CH.register({
  id: "monk", name: "Monk", tag: "Speed · Melee", accent: "#ff9a3c",
  desc: "Trains body over steel. Fast fists, no armor, no hesitation.",
  stats: { str: 4, agi: 5, int: 2, sta: 3 },
  pal: { h: "#2a1a14", H: "#150d0a", a: "#e0a880", A: "#b07850", b: "#e8e2d0", B: "#b8b098", c: "#c2272d", C: "#8a1a22", g: "#ffd04a", G: "#c08a1e" },
  emblem: ["..####..", ".######.", ".#.##.#.", ".######.", "..####..", "...##...", "..####..", ".######."],
  front: [
    CH.layer(1, [
      "........hh........"
    ]),
    CH.layer(4, [
      ".....cccccccc....."
    ]),
    CH.layer(10, [
      "...aAaaaAAaaaAa...",
      "...aAaaaaaaaaAa...",
      "...aAaaaAAaaaAa...",
      "...aAaaaaaaaaAa...",
      "...ssccccccccss..."
    ]),
    CH.layer(13, [
      ".g................",
      "..g..............."
    ]),
    CH.layer(19, [
      "....ssss..ssss....",
      "....SSSS..SSSS...."
    ])
  ],
  variants: [
    { id: "wanderer", name: "Wanderer", p: {} },
    { id: "flame", name: "Flame", p: { b: "#e0762a", B: "#a04a14", c: "#ffd04a", C: "#c08a1e" } },
    { id: "jade", name: "Jade", p: { b: "#3d9a6a", B: "#27663f", c: "#f2f2e8", C: "#b8b8a8" } },
    { id: "azure", name: "Azure", p: { b: "#3a5ec2", B: "#24408a", c: "#e0e0f0", C: "#a0a0c0" } },
    { id: "sunset", name: "Sunset", p: { b: "#8a4a8a", B: "#5e2e5e", c: "#ff7a3c", C: "#c0481e", a: "#c88a60", A: "#9a5a3a" } }
  ]
});
