import { money } from './config.js';

import {
  portions,
  servings,
  calculatePrice
} from './cake-pricing.js';

export function installPlanner(layout, read, apply) {

  // ----------------------------------------
  // Planner launcher
  // ----------------------------------------

  const bar = document.createElement('button');

  bar.type = 'button';
  bar.id = 'plan-bar';

  bar.setAttribute('aria-haspopup', 'dialog');

  layout.before(bar);

  // ----------------------------------------
  // Planner dialog
  // ----------------------------------------

  const d = document.createElement('dialog');

  d.id = 'planner';

  d.setAttribute(
    'aria-labelledby',
    'plan-title'
  );

  d.innerHTML = `
    <form>

      <button
        type="button"
        id="dismiss"
        aria-label="Close planner"
      >×</button>

      <section>

        <small>Serving & budget planner</small>

        <h2 id="plan-title">
          A slice for
          <em>everyone.</em>
        </h2>

        <div id="inputs">

          <label>
            Guests

            <input
              name="guests"
              type="number"
              min="1"
              max="300"
              required
              autofocus
            >
          </label>

          <label>
            Budget · CAD

            <input
              name="limit"
              type="number"
              min="0"
              max="100000"
              step=".01"
              placeholder="Optional"
            >
          </label>

        </div>

        <label>
          <input
            name="spare"
            type="checkbox"
          >
          Allow 10% extra for seconds
        </label>

        <p>Choose a portion</p>

        <div id="cuts"></div>

        <p>
          Demo estimates. Extra kitchen cakes cost
          $30 each and leave your design intact.
          Your private budget clears on reload.
        </p>

      </section>

      <section>

        <small id="model"></small>

        <div id="ring">
          <strong></strong>
          portions
        </div>

        <div role="status"></div>

        <button id="apply">
          Apply to my cake ↗
        </button>

        <button type="button" id="remove">
          Remove plan
        </button>

      </section>

    </form>
  `;

  document.body.append(d);

  const $ = selector => d.querySelector(selector);

  const {
    guests,
    limit,
    spare
  } = $('form').elements;

  const sizes = [
    'Generous',
    'Classic',
    'Petite'
  ];

  let cut;
  let plan;
  let budget = '';

  // ----------------------------------------
  // Calculate using the existing cake
  // ----------------------------------------

  const cost = p => calculatePrice({
    ...read(),
    plan: p
  }).total;

  function gap(total, cap) {
    if (!cap) return '';

    const diff = Math.round(
      (Number(cap) - total) * 100
    );

    if (diff === 0) {
      return 'On budget';
    }

    return (
      '$' +
      (Math.abs(diff) / 100).toFixed(2) +
      (diff < 0
        ? ' over budget'
        : ' left')
    );
  }

  // ----------------------------------------
  // Live calculations
  // ----------------------------------------

  function draw() {

    const valid = $('form').checkValidity();

    $('#apply').disabled = !valid;
    $('#ring').hidden = !valid;

    if (!valid) {

      $('[role=status]').textContent =
        'Enter 1–300 guests and a valid optional budget.';

      $('#cuts').replaceChildren();

      return;
    }

    plan = {
      guests: guests.valueAsNumber,
      spare: spare.checked,
      cut
    };

    const {
      base,
      count,
      seats,
      batch
    } = servings({
      ...read(),
      plan
    });

    const total = cost(plan);

    // Cake configuration

    $('#model').textContent =
      read().shape +
      ' · ' +
      read().tiers +
      ' tier' +
      (read().tiers === 'Two' ? 's' : '');

    // Animated capacity ring

    $('#ring').style.setProperty(
      '--share',
      plan.guests / seats * 360 + 'deg'
    );

    $('strong').textContent = seats;

    // Live summary

    $('[role=status]').innerHTML = `
      ${plan.guests} guests ·
      ${seats - plan.guests} spare

      <p>
        ${base} from your design
        ${
          count
            ? ' + ' +
              count +
              ' × ' +
              batch +
              ' from kitchen cakes'
            : ''
        }
      </p>

      <b>${money.format(total)} CAD</b>

      · $${(total / plan.guests).toFixed(2)}
      per guest

      <div>
        ${gap(total, limit.value)}
      </div>
    `;

    // --------------------------------------
    // Intelligent budget suggestions
    // --------------------------------------

    if (
      limit.value &&
      total > Number(limit.value)
    ) {

      const fit = Object.keys(portions).find(
        key => cost({
          ...plan,
          cut: key
        }) <= Number(limit.value)
      );

      const tip = document.createElement('p');

      tip.textContent = fit
        ? 'Try ' +
          fit +
          ' portions to save ' +
          money.format(
            total - cost({
              ...plan,
              cut: fit
            })
          ) +
          '.'

        : 'Lowest total for this design is ' +
          money.format(
            cost({
              ...plan,
              cut: 'Tasting'
            })
          ) +
          '.';

      $('[role=status]').append(tip);
    }

    // --------------------------------------
    // Portion comparison cards
    // --------------------------------------

    Object.keys(portions).forEach((key, i) => {

      let b = $('#cuts').children[i];

      if (!b) {

        b = document.createElement('button');

        b.type = 'button';

        b.onclick = () => {
          cut = key;
          draw();
        };

        $('#cuts').append(b);
      }

      const amount = cost({
        ...plan,
        cut: key
      });

      b.setAttribute(
        'aria-pressed',
        key === cut
      );

      b.innerHTML = `
        <span>
          ${key} · ${sizes[i]}
        </span>

        <span>
          ${money.format(amount)}

          ${
            limit.value &&
            amount <= Number(limit.value)
              ? '✓'
              : ''
          }
        </span>
      `;
    });
  }

  // ----------------------------------------
  // Open planner
  // ----------------------------------------

  bar.onclick = () => {

    const p = read().plan;

    guests.value = p?.guests ?? 12;

    spare.checked = p?.spare ?? false;

    cut = p?.cut ?? 'Party';

    limit.value = budget;

    $('#remove').hidden = !p;

    draw();

    d.showModal();
  };

  $('form').oninput = draw;

  $('#dismiss').onclick = () => {
    d.close();
  };

  // ----------------------------------------
  // Apply and remove plans
  // ----------------------------------------

  function commit(p) {

    budget = p ? limit.value : '';

    d.close();

    apply(p);
  }

  $('form').onsubmit = event => {

    event.preventDefault();

    draw();

    if (!$('#apply').disabled) {
      commit(plan);
    }
  };

  $('#remove').onclick = () => {
    commit(null);
  };

  // ----------------------------------------
  // Refresh studio summary
  // ----------------------------------------

  return () => {

    const p = read().plan;

    const result = servings({
      ...read(),

      plan: p || {
        guests: 1,
        cut: 'Party'
      }
    });

    bar.innerHTML = `
      <span>
        ◔ &nbsp; Serving & budget planner
      </span>

      <span>
        ${
          p
            ? p.guests +
              ' guests · ' +
              result.seats +
              ' portions · ' +
              money.format(cost(p)) +
              (
                budget
                  ? ' · ' + gap(cost(p), budget)
                  : ''
              )

            : 'About ' +
              result.base +
              ' party portions'
        }

        &nbsp; ${p ? 'Edit' : 'Plan'} ↗
      </span>
    `;
  };
}