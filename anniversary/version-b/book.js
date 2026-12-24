import { words, memories } from './content.js';
import { animateMemoryLight, clearMemoryLight } from './memory-light.js';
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
  flowerSource,
  photoRequest = 0,
  closing = false;
function display(panel, title) {
  if (panel !== figure) {
    photoRequest++;
    flowerSource = null;
    clearMemoryLight();
    book.classList.remove('flower-memory', 'framed');
  }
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
export function view(m, list = memories, albumOrigin = false, source = null) {
  current = m;
  collection = list;
  fromAlbum = albumOrigin;
  if (!book.open || figure.hidden) flowerSource = source;
  const request = ++photoRequest;
  clearMemoryLight();
  book.classList.toggle('flower-memory', Boolean(flowerSource) && !motion.matches);
  if (source) book.classList.remove('framed');
  $('grid').hidden = !fromAlbum;
  display(figure, 'A memory');
  const status = figure.querySelector('span');
  status.textContent = 'Opening your memory…';
  paper.classList.remove('ready');

  photo.alt = m.caption || 'A photograph from our year together';
  photo.src = m.src;
  figure.querySelector('figcaption').textContent = [m.caption, m.date].filter(Boolean).join(' · ');
  $('nextPhoto').hidden = $('prevPhoto').hidden = list.length < 2;

  const active = () => request === photoRequest && book.open && !figure.hidden && !closing;
  photo.decode().then(
    () => {
      if (!active()) return;
      status.textContent = '';
      const reveal = () => {
        paper.classList.add('ready');
        book.classList.add('framed');
      };
      if (source && !motion.matches) animateMemoryLight({ source, paper, reveal });
      else reveal();
    },
    () => {
      if (active()) status.textContent = 'This photograph couldn’t load. Try again.';
    },
  );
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
  photoRequest++;
  clearMemoryLight();
  if (figure.hidden || motion.matches || !paper.classList.contains('ready')) {
    book.close();
    return;
  }
  closing = true;
  paper.classList.remove('ready');
  book.classList.remove('framed');
  const finish = () => {
    closing = false;
    book.close();
  };
  if (flowerSource && !flowerSource.hidden)
    animateMemoryLight({ source: flowerSource, paper, returning: true, complete: finish });
  else setTimeout(finish, 360);
}
book.addEventListener('close', () => {
  clearMemoryLight();
  book.classList.remove('flower-memory', 'framed');
  flowerSource = null;
});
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
