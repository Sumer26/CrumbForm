import { money, toppingName } from './config.js';

// Fictional CAD prices for the interactive estimate.
export const PRICING = {
  demo: true,
  base: { One: 68, Two: 148 },
  shape: { Round: 0, Heart: 12, Square: 8 },
  finish: {
    Smooth: 0,
    Piping: 16,
    'Chocolate drip': 12,
    'White chocolate drip': 14,
    'Caramel drip': 10
  },
  toppings: { Cherries: 2, Candles: 1, Sprinkles: 1, Pearls: 1 },
  message: 5
};

export function calculatePrice(state) {
  const lines = [
    {
      label: state.tiers === 'Two'
        ? 'Two-tier cake'
        : 'Single-tier cake',
      amount: PRICING.base[state.tiers]
    },
    {
      label: `${state.shape} shape`,
      amount: PRICING.shape[state.shape] || 0
    },
    {
      label: state.finish,
      amount: PRICING.finish[state.finish] || 0
    }
  ];

  const counts = new Map();

  state.placements.forEach(({ type }) => {
    counts.set(type, (counts.get(type) || 0) + 1);
  });

  counts.forEach((quantity, type) => {
    lines.push({
      label: `${quantity} × ${toppingName(type, quantity)}`,
      amount: quantity * (PRICING.toppings[type] || 0)
    });
  });

  if (state.message.trim()) {
    lines.push({
      label: 'Personalised message',
      amount: PRICING.message
    });
  }

  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0)
  };
}

export function createPricePanel(parent) {
  const panel = document.createElement('aside');
  panel.className = 'cake-price';
  panel.id = 'estimate';
  panel.setAttribute('aria-label', 'Cake price estimate');

  panel.innerHTML = `
    <div class="cake-price__heading">
      <span>Your cake, itemised</span>
      <span>${PRICING.demo ? 'DEMO · CAD' : 'ESTIMATE'}</span>
    </div>
    <dl class="cake-price__lines"></dl>
    <div class="cake-price__total">
      <span>Estimated total</span>
      <strong aria-live="polite" aria-atomic="true"></strong>
    </div>
    <p>
      ${
        PRICING.demo
          ? 'Illustrative prices in Canadian dollars. Flavours are included in the base price.'
          : 'Final price depends on size, flavour and decoration details.'
      }
    </p>
  `;

  parent.append(panel);

  return state => {
    const price = calculatePrice(state);
    const list = panel.querySelector('dl');

    list.replaceChildren();

    price.lines.forEach(line => {

      const row = document.createElement('div');
      const label = document.createElement('dt');
      const amount = document.createElement('dd');

      label.textContent = line.label;
      amount.textContent = line.amount === 0
        ? 'Included'
        : money.format(line.amount);

      row.append(label, amount);
      list.append(row);
    });

    const total = panel.querySelector('strong');
    const formattedTotal = money.format(price.total);

    if (total.textContent !== formattedTotal) {
      total.textContent = formattedTotal;
      const preview = parent.closest('.cake-customizer')?.querySelector('#preview-cost');
      if (preview) preview.textContent = `${formattedTotal} CAD · Demo`;
    }
  };
}
