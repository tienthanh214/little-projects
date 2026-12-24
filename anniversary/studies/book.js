import { words, memories } from './content.js';
export const $ = (id) => document.getElementById(id);
export const book = $('book');
const article = book.querySelector('article'),
  figure = book.querySelector('figure'),
  photo = figure.querySelector('img');
const gallery = $('gallery'),
  grid = gallery.querySelector('div'),
  paper = $('paper');
const motion = matchMedia('(prefers-reduced-motion:reduce)');
let current,
  collection,
  fromAlbum = false,
  lastTile,
  closing = false;
function display(panel, title) {
  for (const el of [article, figure, gallery]) el.hidden = el !== panel;
  book.setAttribute('aria-label', title);
  if (!book.open) book.showModal();
  $('close').focus({ preventScroll: true });
  book.scrollTop = 0;
}
for (const line of [words.name || words.greeting, ...words.letter, words.signature]) {
  if (!line) continue;
  const p = document.createElement('p');
  p.textContent = line;
  article.append(p);
}
export function letter() {
  display(article, words.envelope);
}
$('album').textContent =
  $('browse').textContent =
  gallery.querySelector('h2').textContent =
    words.memories;
export function album() {
  if (!grid.childElementCount) {
    memories.forEach((m, i) => {
      const tile = document.createElement('button'),
        thumb = new Image();
      tile.className = 'tile';
      thumb.loading = 'lazy';
      thumb.alt = m.caption || 'Open photograph ' + (i + 1);
      thumb.src = m.thumb;
      tile.append(thumb);
      tile.onclick = () => {
        lastTile = tile;
        view(m, memories, true);
      };
      grid.append(tile);
    });
  }
  display(gallery, words.memories);
  if (lastTile) {
    lastTile.focus();
    lastTile.scrollIntoView({ block: 'nearest' });
  }
}
function scatter(reverse = false) {
  const garden = $('petals');
  garden.replaceChildren();
  if (motion.matches) return;
  const rect = paper.getBoundingClientRect();
  for (let i = 0; i < 44; i++) {
    const s = document.createElement('i'),
      a = i * 2.4,
      side = i % 2 === 0;
    s.style.left = rect.left + rect.width * (side ? Math.random() : i % 4 === 1 ? 0 : 1) + 'px';
    s.style.top = rect.top + rect.height * (side ? (i % 4 === 0 ? 0 : 1) : Math.random()) + 'px';
    garden.append(s);
    s.animate(
      [
        { opacity: 0, transform: 'translate(' + Math.cos(a) * 126 + 'px,110px) rotate(0deg)' },
        { opacity: 1, offset: 0.5 },
        { opacity: 0, transform: 'translate(0,0) rotate(' + a * 12 + 'deg)' },
      ],
      {
        duration: reverse ? 400 : 1100,
        delay: Math.random() * (reverse ? 90 : 360),
        direction: reverse ? 'reverse' : 'normal',
        fill: 'both',
      },
    );
  }
}
export function view(m, list = memories, albumOrigin = false, source = null) {
  current = m;
  collection = list;
  fromAlbum = albumOrigin;
  $('grid').hidden = !fromAlbum;
  display(figure, 'A memory');
  const status = figure.querySelector('span');
  status.textContent = 'Opening your memory…';
  paper.classList.remove('ready');
  photo.onload = () => {
    status.textContent = '';
    if (!book.open || figure.hidden || closing) return;
    paper.classList.add('ready');
    scatter();
    if (source && !motion.matches) {
      const b = source.getBoundingClientRect();
      paper.animate(
        [
          {
            transform:
              'translate(' +
              (b.left + b.width / 2 - innerWidth / 2) +
              'px,' +
              (b.top + b.height / 2 - innerHeight / 2) +
              'px) scale(.12) rotate(-5deg)',
            opacity: 0,
          },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 940, easing: 'cubic-bezier(.18,.75,.16,1)' },
      );
    }
  };
  photo.onerror = () => {
    status.textContent = 'This photograph couldn’t load. Try again.';
  };
  photo.alt = m.caption || 'A photograph from our year together';
  photo.src = m.src;
  figure.querySelector('figcaption').textContent = [m.caption, m.date].filter(Boolean).join(' · ');
  $('nextPhoto').hidden = $('prevPhoto').hidden = list.length < 2;
}
function step(dir) {
  if (figure.hidden || closing) return;
  view(
    collection[(collection.indexOf(current) + collection.length + dir) % collection.length],
    collection,
    fromAlbum,
  );
}
function close() {
  if (closing) return;
  if (figure.hidden || motion.matches) {
    book.close();
    return;
  }
  closing = true;
  scatter(true);
  paper.classList.remove('ready');
  setTimeout(() => {
    closing = false;
    book.close();
  }, 380);
}
$('close').onclick = close;
book.oncancel = (e) => {
  e.preventDefault();
  close();
};
book.onclick = (e) => {
  if (e.target === book || e.target === figure) close();
};
$('prevPhoto').onclick = () => step(-1);
$('nextPhoto').onclick = () => step(1);
$('grid').onclick = album;
book.onkeydown = (e) => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
};
let start;
paper.onpointerdown = (e) => {
  if (e.isPrimary) {
    start = [e.clientX, e.clientY];
    paper.setPointerCapture(e.pointerId);
  }
};
paper.onpointerup = (e) => {
  if (!start) return;
  const dx = e.clientX - start[0];
  if (Math.abs(dx) > Math.max(38, Math.abs(e.clientY - start[1]))) step(-Math.sign(dx));
  start = null;
};
paper.onpointercancel = () => (start = null);
$('album').onclick = $('browse').onclick = album;
$('letter').onclick = $('read').onclick = letter;
const options = $('options');
function toggle(open) {
  options.hidden = !open;
  $('menu').setAttribute('aria-expanded', String(open));
}
$('menu').onclick = () => toggle(options.hidden);
document.addEventListener('click', (e) => {
  if (!e.target.closest('header') || e.target.closest('#options button')) toggle(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !options.hidden) {
    toggle(false);
    $('menu').focus();
  }
});
export function fallback(error) {
  console.error(error);
  document.body.classList.add('fallback');
  $('loading').hidden = false;
  $('loading').textContent = words.headline;
  $('garden').hidden = false;
}
