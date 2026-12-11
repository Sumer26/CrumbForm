import { writingColour } from './lettering.js';
import { calculatePrice, PRICING } from './cake-pricing.js';
import { findFlavour } from './data/flavours.js';
import { colours, appearanceFields, money, dripColours, toppingName } from './config.js';

let pdfLibrary;

function loadPDFLibrary() {
  if (window.jspdf?.jsPDF) {
    return Promise.resolve(window.jspdf.jsPDF);
  }

  if (!pdfLibrary) {
    pdfLibrary = new Promise((resolve, reject) => {
      const script = document.createElement('script');

      script.src =
        './js/vendor/pdf.js';

      script.onload = () => {
        if (window.jspdf?.jsPDF) {
          resolve(window.jspdf.jsPDF);
        } else {
          pdfLibrary = null;
          script.remove();
          reject(new Error('PDF library did not initialise.'));
        }
      };

      script.onerror = () => {
        pdfLibrary = null;
        script.remove();
        reject(new Error('Could not load the PDF library.'));
      };

      document.head.append(script);
    });
  }

  return pdfLibrary;
}

export async function downloadDesignPDF({ state, preview }) {
  const jsPDF = await loadPDFLibrary();
  await document.fonts.ready;

  const image = new Image();
  image.src = preview;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;

  const context = canvas.getContext('2d');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });

  let y;
  let pageNumber = 0;

  function startPage() {
    context.fillStyle = '#fff9f3';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = '#451329';
    context.font = '48px Georgia, serif';
    context.fillText('Crumbform', 90, 100);

    context.font = '18px Arial, sans-serif';
    context.fillText('CAKE STUDIO / YOUR CAKE DESIGN', 90, 138);

    context.fillStyle = '#902046';
    context.fillText(
      PRICING.demo ? 'DEMO PRICING · CAD · DESIGN STUDY' : 'ESTIMATE — SUBJECT TO CONFIRMATION',
      90,
      180
    );

    y = 230;
  }

  function finishPage() {
    context.fillStyle = '#796b60';
    context.font = '16px Arial, sans-serif';
    context.fillText(
      'Crumbform  /  Design study     ·     Colours are approximate. No order was placed.',
      90,
      1670
    );

    if (pageNumber) pdf.addPage();

    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      0,
      0,
      210,
      297,
      undefined,
      'FAST'
    );

    pageNumber += 1;
  }

  function line(text, size = 23, colour = '#493b31') {
    context.font = `${size}px Arial, sans-serif`;

    // Wrap by characters so long unbroken messages also fit.
    const lines = [];
    let current = '';

    for (const character of String(text)) {
      if (
        character === '\n' ||
        context.measureText(current + character).width > 1060
      ) {
        lines.push(current);
        current = character === '\n' ? '' : character;
      } else {
        current += character;
      }
    }

    if (current) lines.push(current);

    for (const textLine of lines) {
      if (y + size * 1.5 > 1600) {
        finishPage();
        startPage();
      }

      context.font = `${size}px Arial, sans-serif`;
      context.fillStyle = colour;
      context.fillText(textLine, 90, y);

      y += size * 1.5;
    }

    y += 8;
  }

  startPage();

  const imageScale = Math.min(1060 / image.width, 530 / image.height);
  const width = image.width * imageScale;
  const height = image.height * imageScale;

  context.drawImage(image, (1240 - width) / 2, y, width, height);
  y += height + 50;

  const flavour = findFlavour(state.flavour);

  const appearance = state.appearance || {};

  function validHex(value) {
    return typeof value === 'string' &&
      /^#[0-9a-f]{6}$/i.test(value);
  }

  function colourDescription(hex) {
    const match = Object.entries(colours).find(
      ([, value]) => value.toLowerCase() === hex.toLowerCase()
    );

    return match
      ? `${match[0]} (${hex.toUpperCase()})`
      : `Custom colour (${hex.toUpperCase()})`;
  }

  const icingHex = validHex(appearance.icingColour)
    ? appearance.icingColour
    : colours[state.colour] || colours.Ivory;

  const icingName = Object.entries(colours).find(
    ([, value]) => value.toLowerCase() === icingHex.toLowerCase()
  )?.[0] || 'Custom colour';

  line(`${icingName} / ${state.shape}`, 32);
  line(`Tiers: ${state.tiers} · Finish: ${state.finish}`);
  line(`Flavour: ${flavour?.name || 'To be confirmed'}`);

  if (flavour) {
    line(
      `Sample menu price: ${money.format(flavour.price)} CAD. Flavour is included in the estimate.`,
      19,
      '#796b60'
    );
  }

  line(`Message: ${state.message || 'None'}`);

  y += 12;
  line('COLOUR DETAILS', 19, '#902046');

  line(`Icing: ${colourDescription(icingHex)}`, 21);

  const placedTypes = new Set(
    (state.placements || []).map(item => item.type)
  );

  const activeColourFields = {
    pipingColour: state.finish === 'Piping',
    dripColour: state.finish.toLowerCase().includes('drip'),
    messageColour: Boolean(state.message?.trim()),
    cherryColour: placedTypes.has('Cherries'),
    candleColour: placedTypes.has('Candles'),
    pearlColour: placedTypes.has('Pearls'),
    sprinkleColour: placedTypes.has('Sprinkles')
  };

  const defaultColourValues = {
    pipingColour: icingHex,
    messageColour: writingColour(state),
    dripColour: dripColours[state.finish] || '#381c13',
    cherryColour: '#8f1223',
    candleColour: '#fff0cf',
    pearlColour: '#fff2db'
  };

  appearanceFields.forEach(({ key, label }) => {
    if (key === 'icingColour' || !activeColourFields[key]) return;

    let description;

    if (validHex(appearance[key])) {
      description = colourDescription(appearance[key]);
    } else if (defaultColourValues[key]) {
      description = colourDescription(defaultColourValues[key]);
    } else {
      description = 'Mixed ivory, rose, green, lavender and cocoa';
    }

    line(`${label}: ${description}`, 21);
  });

  line(
    'Colours are visual references. Handmade icing shades may vary.',
    18,
    '#796b60'
  );

  y += 12;

  const decorations = new Map();

  state.placements.forEach(item => {
    const tier = item.tier ?? (state.tiers === 'Two' ? 1 : 0);
    const location = state.tiers === 'Two'
      ? tier === 1 ? 'upper tier' : 'lower tier'
      : 'cake';

    const label = `${item.type} — ${location}, ${item.surface || 'top'}`;

    decorations.set(label, (decorations.get(label) || 0) + 1);
  });

  line('DECORATIONS', 19, '#902046');

  if (!decorations.size) line('No decorations placed.', 21);

  decorations.forEach((count, label) => {
    const [type, location] = label.split(' — ');
    line(`${count} × ${toppingName(type, count)} — ${location}`, 21);
  });

  y += 12;

  line(
    PRICING.demo ? 'ITEMISED DEMO ESTIMATE' : 'ITEMISED ESTIMATE',
    19,
    '#902046'
  );

  const estimate = calculatePrice(state);

  estimate.lines.forEach(item => {
    const amount = item.amount === 0
        ? 'Included'
        : money.format(item.amount);

    line(`${item.label} — ${amount}`, 21);
    });

  line(`Total: ${money.format(estimate.total)} CAD`, 30);

  if (PRICING.demo) {
    line(
      'All amounts are fictional examples for this portfolio project.',
      19,
      '#902046'
    );
  }

  finishPage();
  pdf.save('Crumbform-design.pdf');
}
