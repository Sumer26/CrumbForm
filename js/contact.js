import { flavours, categoryLabel, savedFlavour } from './data/flavours.js';
import { initialiseCakePicker } from './enquiry-cakes.js';
import { initialiseInspiration } from './enquiry-inspiration.js';
const form = document.getElementById('studio-form');
initialiseInspiration(form);
const cakePicker = initialiseCakePicker(form);

const steps = [
  ...form.querySelectorAll('[data-studio-step]')
];

const field = name => form.elements.namedItem(name);

const selected = name =>
  form.querySelector(`input[name="${name}"]:checked`)?.value
  || 'To be confirmed';

const date = document.getElementById('studio-date');
const today = new Date();

date.min = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, '0'),
  String(today.getDate()).padStart(2, '0')
].join('-');

const back = document.getElementById('studio-back');
const next = document.getElementById('studio-next');
const send = document.getElementById('studio-send');

let current = 0;

function updateSummary() {
  const guests = field('studio-guests').value;

  const guestText = guests === 'Not sure yet'
    ? 'Guest count to confirm'
    : `${guests} guests`;

  document.getElementById('studio-summary').textContent = [
    selected('studio-occasion'),
    cakePicker.summary(),
    guestText,
    field('studio-flavour').value
  ].join(' · ');
}

function show(index, focus = false) {
  current = Math.max(
    0,
    Math.min(steps.length - 1, index)
  );

  steps.forEach((step, i) => {
    step.hidden = i !== current;
    step.classList.toggle('is-current', i === current);
  });

  back.hidden = current === 0;
  next.hidden = current === steps.length - 1;
  send.hidden = current !== steps.length - 1;

  document.getElementById('studio-step-indicator').textContent =
    `0${current + 1} / 0${steps.length}`;

  document.getElementById('studio-progress-bar').style.transform =
    `scaleX(${(current + 1) / steps.length})`;

  updateSummary();

  if (focus) {
    const legend = steps[current].querySelector('legend');
    legend.tabIndex = -1;
    legend.focus({ preventScroll: true });

    legend.scrollIntoView({
      block: 'nearest',
      behavior: 'instant'
    });
  }
}

function validateStep(index) {
  // Validate the cake selection once.
  if (index === 1 && !cakePicker.validate()) {
    show(index);
    cakePicker.validate();
    return false;
  }

  const inputs = [
    ...steps[index].querySelectorAll('input, select, textarea')
  ];

  for (const input of inputs) {
    if (input.disabled) continue;

    if (!input.checkValidity()) {
      show(index);
      input.reportValidity();
      return false;
    }
  }

  return true;
}

next.addEventListener('click', () => {
  if (validateStep(current)) {
    show(current + 1, true);
  }
});

back.addEventListener('click', () => {
  show(current - 1, true);
});

const flavour = field('studio-flavour');
for (const category of new Set(flavours.map(item => item.category))) {
  const group = document.createElement('optgroup');
  group.label = categoryLabel(category);
  for (const item of flavours.filter(f => f.category === category)) {
    group.append(new Option(item.name, item.name));
  }
  flavour.append(group);
}
flavour.value = (cakePicker.flavour() || savedFlavour())?.name || 'Undecided';

const result = document.getElementById('brief-output');
const brief = document.getElementById('brief-text');
const status = document.getElementById('brief-status');
const progress = document.querySelector('.studio-progress');
const heading = document.querySelector('.studio-topline');

function setResult(visible) {
  form.hidden = heading.hidden = progress.hidden = visible;
  result.hidden = !visible;
  status.textContent = '';
  if (visible) document.getElementById('brief-title').focus();
}

form.addEventListener('pick-cake', event => {
  setResult(false);
  cakePicker.pickCake(event.detail);
  show(1, true);
});
form.addEventListener('change', event => {
  if (event.target.name === 'cake-source' && cakePicker.flavour()) {
    flavour.value = cakePicker.flavour().name;
  }
  updateSummary();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (current < steps.length - 1) {
    if (validateStep(current)) show(current + 1, true);
    return;
  }
  for (let i = 0; i < steps.length; i++) {
    if (!validateStep(i)) return;
  }

  brief.textContent = [
    'Crumbform  /  Design brief',
    field('studio-name').value.trim() || selected('studio-occasion'),
    '',
    'Occasion  ·  ' + selected('studio-occasion'),
    'Date  ·  ' + (date.value || 'Undecided'),
    'Guests  ·  ' + field('studio-guests').value,
    cakePicker.summary(),
    'Flavour  ·  ' + flavour.value,
    'Notes  ·  ' + (field('studio-notes').value.trim() || 'None'),
    '',
    'Portfolio demo. No booking or order was placed.'
  ].join('\n');
  setResult(true);
});

document.getElementById('copy-brief').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(brief.textContent);
    status.textContent = 'Copied to your clipboard.';
  } catch {
    const range = new Range();
    range.selectNodeContents(brief);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Text selected. Use Copy on your device.';
  }
});
document.getElementById('download-brief').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([brief.textContent], { type: 'text/plain;charset=utf-8' }));
  link.download = 'Crumbform-brief.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
});
document.getElementById('edit-brief').addEventListener('click', () => {
  setResult(false);
  show(steps.length - 1, true);
});

show(0);
