import { colours, dripColours } from './config.js';
import { getFlavourPalette } from './data/flavour-palettes.js';

function luminance(hex) {
  return [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const channel = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    const linear = channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
    return sum + weight * linear;
  }, 0);
}

export function contrast(a, b) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Preserve a hand-picked colour. For automatic writing, try the flavour's shade
// first and switch inks when the visible surface would hide the message.
export function writingColour(state, palette = getFlavourPalette(state.flavour)) {
  const { messageColour, icingColour, dripColour } = state.appearance;
  if (messageColour) return messageColour;

  const top = dripColours[state.finish]
    ? dripColour || dripColours[state.finish]
    : icingColour || colours[state.colour];

  const preferred = palette.appearance.messageColour;
  if (icingColour === palette.appearance.icingColour && contrast(top, preferred) >= 4.5) {
    return preferred;
  }

  const inks = ['#46162a', '#fff8e9', '#200e14', '#ffffff', '#000000'];
  return inks.find(ink => contrast(top, ink) >= 4.5);
}
