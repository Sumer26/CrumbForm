// Illustrative interiors for Crumbform's fictional menu.
// These are visual concepts, not bakery recipes.

const layer = (
  name,
  colour,
  filling,
  fillingColour,
  cream = 'Vanilla cream',
  creamColour = '#fff0d6'
) => ({
  parts: [
    { name, colour },
    { name: filling, colour: fillingColour },
    { name: cream, colour: creamColour }
  ],
  bands: [0, 2, 1, 0, 2, 1, 0]
});

const tea = (name, colour, glaze, glazeColour) => ({
  parts: [
    { name, colour },
    { name: glaze, colour: glazeColour }
  ],
  bands: [1, 0]
});

export const interiors = {
  'Yuzu Cloud': layer(
    'Vanilla sponge', '#d8b775',
    'Yuzu curd', '#edc34e'
  ),

  'Honey & Thyme': layer(
    'Honey sponge', '#bb8a4c',
    'Honey cream', '#dfbd75',
    'Thyme cream', '#d6d8b4'
  ),

  'Hazelnut Praline': layer(
    'Hazelnut sponge', '#a57145',
    'Praline', '#77452c'
  ),

  'Black Sesame': layer(
    'Sesame sponge', '#77716a',
    'Sesame cream', '#a7a29b'
  ),

  'Malt & Fudge': layer(
    'Malted chocolate sponge', '#76503a',
    'Chocolate fudge', '#40251c'
  ),

  'Vanilla Stracciatella': layer(
    'Vanilla sponge', '#dac18b',
    'Chocolate flecks', '#674936'
  ),

  'Espresso Truffle': layer(
    'Coffee sponge', '#916244',
    'Truffle ganache', '#3d261f',
    'Coffee cream', '#cfad8c'
  ),

  'Cherry Hibiscus': layer(
    'Vanilla sponge', '#d4b080',
    'Cherry & hibiscus', '#9c3e57'
  ),

  'Wild Blueberry': layer(
    'Vanilla sponge', '#d5b57c',
    'Blueberry compote', '#65517d'
  ),

  'Cardamom Latte': layer(
    'Cardamom sponge', '#c2a274',
    'Coffee cream', '#b58a67'
  ),

  'Peach Melba': layer(
    'Vanilla sponge', '#dbb87d',
    'Raspberry ribbon', '#b95168',
    'Peach cream', '#efbb97'
  ),

  'Cocoa & Tonka': layer(
    'Cocoa sponge', '#714934',
    'Dark ganache', '#39251d',
    'Tonka cream', '#dfc7a4'
  ),

  'Brown Butter': tea(
    'Brown butter crumb', '#bb8e54',
    'Butter glaze', '#e3c58b'
  ),

  'Cacao Nib': tea(
    'Cocoa crumb', '#76523b',
    'Chocolate glaze', '#442c21'
  ),

  'Salted Toffee': tea(
    'Toffee crumb', '#b78349',
    'Caramel glaze', '#b97939'
  ),

  'Earl Grey Marble': tea(
    'Tea & cocoa crumb', '#a68d73',
    'Vanilla glaze', '#ebddc4'
  ),

  'Spiced Carrot': tea(
    'Spiced carrot crumb', '#c18950',
    'Cream glaze', '#f2e1c5'
  ),

  'Blood Orange': tea(
    'Orange crumb', '#d6a65f',
    'Orange glaze', '#db8f50'
  ),

  'Pistachio & Lime': tea(
    'Pistachio crumb', '#a5b275',
    'Lime glaze', '#d6dcaa'
  ),

  'Maple Pecan': tea(
    'Maple pecan crumb', '#b38a5d',
    'Maple glaze', '#ca9e61'
  )
};

export function getInterior(flavour) {
  return interiors[flavour?.name] || interiors['Yuzu Cloud'];
}