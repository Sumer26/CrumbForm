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
  // ========================================
// CRUMBFORM — SERVING INTELLIGENCE
// Illustrative portfolio calculations
// ========================================

export const portions = {
  Dessert: 8,
  Party: 12,
  Tasting: 16
};

export function cleanPlan(p) {
  if (
    Number.isInteger(p?.guests) &&
    p.guests >= 1 &&
    p.guests <= 300 &&
    Object.keys(portions).includes(p.cut)
  ) {
    return {
      guests: p.guests,
      cut: p.cut,
      spare: p.spare === true
    };
  }

  return null;
}

export function servings(state) {
  const p = cleanPlan(state.plan);

  if (!p) return null;

  const units = {
    Round: 12,
    Heart: 10,
    Square: 15
  }[state.shape] + (
    state.tiers === 'Two' ? 16 : 0
  );

  const batch = portions[p.cut];

  const base = Math.floor(
    units * batch / 12
  );

  const target = p.guests + (
    p.spare
      ? Math.ceil(p.guests / 10)
      : 0
  );

  const count = Math.max(
    0,
    Math.ceil((target - base) / batch)
  );

  const seats = base + count * batch;

  const label =
    p.guests + ' guests · ' +
    seats + ' ' +
    p.cut.toLowerCase() +
    ' portions' +
    (p.spare ? ' (10% reserve requested)' : '');

  return {
    base,
    count,
    seats,
    batch,
    label,
    amount: count * 30
  };
}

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
  const plan = servings(state);

if (plan) {
  lines.push({
    label: plan.label,
    amount: 0
  });

  if (plan.count) {
    lines.push({
      label:
        plan.count +
        ' × kitchen cake (' +
        plan.batch +
        ' portions each)',

      amount: plan.amount
    });
  }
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
