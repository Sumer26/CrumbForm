// One entry per original rendered study. The last three fields drive the live remix.
export const cakes = [
  ['Ribbon Club', 'ribbon-club', 'romantic', 'Two shades of rose buttercream, draped pearls and a crown of cherries.', '#f1acc0', '#fff2dc', 'Two'],
  ['Limoncello', 'limoncello', 'vintage', 'A lemon-yellow cake with a scattering of ivory daisies and tiny gold centres.', '#f9e7ab', '#fff5de', 'One'],
  ['After Dinner', 'after-dinner', 'classic', 'Chocolate ganache spills over coffee buttercream, topped with dark cherries.', '#6c392d', '#d69683', 'One', 'Chocolate drip'],
  ['Blue Hour', 'blue-hour', 'vintage', 'Fine garlands of vanilla icing and little white flowers on powder blue.', '#94b9d8', '#faf5e5', 'One'],
  ['Fig Leaf', 'fig-leaf', 'romantic', 'Soft pistachio tiers with a ring of dark fruit and gold pearls.', '#b9c88d', '#fff3d7', 'Two'],
  ['Velour', 'velour', 'romantic', 'A crimson cylinder punctuated by gold dots and vibrant pink swirls.', '#991531', '#ed819a', 'One'],
  ['Sunday Best', 'sunday-best', 'classic', 'A glossy chocolate edge meets soft vanilla and a neat ring of cherries.', '#ffecda', '#fff9e5', 'One', 'Chocolate drip'],
  ['Clementine', 'clementine', 'vintage', 'Citrus buttercream dotted with white daisies and finished with piped stars.', '#ec8553', '#ffecd4', 'One'],
  ['Violet Milk', 'violet-milk', 'romantic', 'Lavender layers dressed with pearl swags, cream flowers and plum accents.', '#b5a3dd', '#f7eee7', 'Two'],
  ['Black Tie', 'black-tie', 'classic', 'Two tiers of bittersweet chocolate with gold detailing and a vanilla border.', '#371e25', '#ffe1bb', 'Two', 'Chocolate drip'],
  ['Confetti', 'confetti', 'occasion', 'Sprinkles tumble across an apricot base with a border of ivory rosettes.', '#f5d6aa', '#fff4d9', 'One'],
  ['Sorbet', 'sorbet', 'romantic', 'Pale coral frosting with pearl chains and a bright red cherry finish.', '#feb5aa', '#ffeee0', 'One'],
  ['Matcha Melt', 'matcha-melt', 'classic', 'A white chocolate pour against green tea icing and deep red fruit.', '#92af79', '#e5f1cc', 'One', 'White chocolate drip'],
  ['Moonflower', 'moonflower', 'vintage', 'Tiny lilac petals with golden centres on a pale lavender canvas.', '#ebe5ec', '#c4a0de', 'One'],
  ['Ginger Snap', 'ginger-snap', 'classic', 'Caramel glaze over spiced buttercream with a soft blond trim.', '#bf7a52', '#fde4b8', 'One', 'Caramel drip'],
  ['Sea Glass', 'sea-glass', 'occasion', 'Two tiers of sea green, scattered sprinkles and an ivory crown.', '#78b4b0', '#fff3cd', 'Two'],
  ['Tulle', 'tulle', 'occasion', 'Peach and blush layers covered with dainty cream flowers.', '#ffded2', '#fdf6e5', 'Two']
];

export const labels = {
  vintage: 'FLORALS', romantic: 'ROMANCE', occasion: 'CELEBRATIONS', classic: 'CLASSICS'
};

export function remixURL(cake) {
  const [, , , , icingColour, pipingColour, tiers, finish = 'Piping'] = cake;
  const design = { shape: 'Round', tiers, finish, message: '', appearance: { icingColour, pipingColour } };
  return 'design.html#' + new URLSearchParams({ design: JSON.stringify(design) });
}
