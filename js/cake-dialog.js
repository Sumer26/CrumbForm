import { labels, remixURL } from './data/catalog.js';

export function initialiseCakeDialog(dialog) {
  let opener;
  const action = dialog.querySelector('#dialog-link');
  const form = document.getElementById('studio-form');
  const remix = document.createElement('a');
  if (!form) {
    remix.className = 'link-line remix';
    remix.textContent = 'Use colours in studio';
    action.after(remix);
    const study = document.createElement('a');

    study.className = 'link-line remix';

    study.textContent =
      'Explore three variations ↗';

    study.id = 'study-link';

    remix.after(study);
  } else {
    action.addEventListener('click', event => {
      event.preventDefault();
      opener = null;
      dialog.close();
      form.dispatchEvent(new CustomEvent('pick-cake', { detail: action.dataset.cake }));
    });
  }

  dialog.querySelector('.dialog-close').addEventListener('click', () => {
    dialog.close();
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();
    const outside =
      event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom;

    if (outside) dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  return function openCake(cake, button) {
    const [name, file, category, description] = cake;
    opener = button;

    const image = dialog.querySelector('#dialog-image');
    image.src = `assets/${file}.webp`;
    image.alt = `${name} cake`;

    dialog.querySelector('#dialog-title').textContent = name;
    dialog.querySelector('#dialog-category').textContent = labels[category];
    dialog.querySelector('#dialog-desc').textContent = description;
    action.href = 'brief.html?cake=' + encodeURIComponent(file);
    action.dataset.cake = file;
    remix.href = remixURL(cake);
    if (!form) {
      dialog.querySelector('#study-link').href =
        'design.html?inspire=' +
        encodeURIComponent(file);
}
    dialog.style.setProperty('--tone', cake[4]);
    dialog.showModal();
  };
}
