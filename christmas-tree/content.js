// Photos appear in this order in the viewer. Add caption and date strings where you want them.
export const photos = [
  { file: '2hgb6fujnt8relkmuobl2ynm7quwc25tmjco1.jpg', alt: 'The two of us beneath Christmas decorations', aspect: 3 / 2 },
  { file: '2hgb6fujntfoa2gz7ojoanoxywgiq7fn8vfi5.jpg', alt: 'The two of us reflected in a mirror among evergreen branches' },
  { file: '2hgb6fujntjnqi4ntfgzvly1zimpwigjwugi3.jpg', alt: 'A portrait beside the Christmas tree' },
  { file: '2HGb6FUJNQ9wlXJIGuT5EkFPeDKw9KW2TkIq.jpg', alt: 'A Christmas tree with red and white ribbons' },
  { file: '2hgb6fujntozm0bc8qyogcqmla65nf03eqxo6.jpg', alt: 'A portrait in a doorway framed by Christmas ornaments' },
  { file: '2hgb6fujnti9ynfn3enhhd16cd5sl2fqcr169.jpg', alt: 'Holding a plush goose beside a Christmas tree' },
  { file: '2hgb6fujntw9giik5q4drdh9sarxyidjpwmw7.jpg', alt: 'A portrait beneath an oversized burgundy bow' },
  { file: '2hgb6fujntce3akir3ulhyngaecroo4nemec11.jpg', alt: 'A little felt bear tucked into evergreen branches' },
  { file: '2hgb6fujntlmookbm41sijxmyuswdyuwwvuq2.jpg', alt: 'A snowman beside a lit Christmas tree and wrapped gifts' },
  { file: '2hgb6fujntc4twpbcnpve4bgjadg19innxts10.jpg', alt: 'A red Santa ornament on a wooden shelf' },
  { file: '2hgb6fujnts4sgkswtwapt3irtbnjs9pp1ii8.jpg', alt: 'A wreath surrounded by Christmas figurines', aspect: 3 / 2 },
  { file: '2hgb6fujntzg5oaylet677xobd9lppmg4uh24.jpg', alt: 'Little white geese among the evergreen decorations' },
  { file: 'IMG_20261218_222342.jpg', alt: 'A selfie together in front of glowing blue lights', aspect: 580 / 1037 },
  { file: 'IMG_20261218_222348.jpg', alt: 'The two of us smiling in front of glowing blue lights', aspect: 1170 / 2080 },
  { file: '2aOboRL1jdg6ynrQkv4fGShKHu56YkiuefLkQjq4.jpg', alt: 'Holding a camera beside a lit Christmas tree', aspect: 3 / 4 },
  { file: '2aOboRL1jg9KJInlKmEeefP9xMMSGDHyNTT6r94C.jpg', alt: 'The two of us smiling beneath Christmas lights', aspect: 16 / 9 },
];

// Tree placements reference the gallery above, beginning at zero.
export const ornaments = [
  { photo: 0, y: 2.42, angle: 0.99, tilt: -7 },
  { photo: 1, y: 1.42, angle: 2.37, tilt: 7 },
  { photo: 2, y: 3.42, angle: 2.25, tilt: -8 },
  { photo: 3, y: 1.04, angle: 0.68, tilt: -9 },
  { photo: 5, y: 1.89, angle: 4.80, tilt: 9 },
  { photo: 6, y: 2.93, angle: 5.21, tilt: -6 },
  { photo: 8, y: 2.18, angle: 3.64, tilt: 7 },
  { photo: 12, y: 3.83, angle: 4.12, tilt: 6 },
  { photo: 13, y: 0.83, angle: 3.98, tilt: -7 },
  { photo: 14, y: 1.25, angle: 4.54, tilt: 7 },
  { photo: 15, y: 2.98, angle: 1.55, tilt: 5 },
];

export const letter = {
  title: 'Merry Christmas!',
  paragraphs: [
    'I tucked a few of my favorite moments into this tree. There are Christmas lights, tiny geese, and even that giant red bow. I’m glad we stopped to take the pictures.',
    'I hope opening them feels like finding one more present under the branches.',
    'Here’s to a cozy Christmas and more little moments worth keeping.',
  ],
  signature: 'With love',
};

// Opening cues are in seconds. Keep them ordered. Rotation is in radians per second.
export const timing = {
  snowbank: [0.46, 3.76],
  rise: [0.75, 3.8],
  garland: [3.25, 5.75],
  lights: [4.05, 6.05],
  gifts: [4.25, 6.2],
  photos: [5.4, 6.9],
  topper: 7.05,
  rotation: 0.103,
};
