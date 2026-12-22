import { archiveUrl, goatcounterUrl, pagePath } from './goatcounter.js?v=paths-1';

const filters = document.getElementById('archive-filters');
const yearFilters = document.getElementById('year-filters');
const tagFilters = document.getElementById('tag-filters');
const list = document.getElementById('project-list');
const template = document.getElementById('project-card');
const count = document.getElementById('result-count');
const empty = document.getElementById('empty-results');
const clear = document.getElementById('clear-filters');
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

async function loadProjects() {
  try {
    const response = await fetch('./projects.json');
    if (!response.ok) throw new Error(`Project list returned HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    document.getElementById('archive-error').hidden = false;
    console.error(error);
    return null;
  }
}

function renderProject(project) {
  const card = template.content.firstElementChild.cloneNode(true);
  const link = card.querySelector('a');
  link.href = project.href;
  link.setAttribute('aria-label', project.title);
  card.querySelector('h2').textContent = project.title;
  card.querySelector('p').textContent = project.description;

  const date = card.querySelector('time');
  date.dateTime = project.created;
  date.textContent = dateFormat.format(new Date(project.created));

  if (project.cover) {
    const image = card.querySelector('img');
    image.src = project.cover;
    image.alt = project.coverAlt;
  } else {
    card.querySelector('.preview').remove();
    link.classList.add('no-cover');
  }

  const tags = card.querySelector('.tags');
  for (const title of project.tags) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = title;
    tags.append(tag);
  }
  tags.hidden = !project.tags.length;
  return card;
}

async function showViews(card) {
  const href = card.querySelector('.project-link').getAttribute('href');
  const path = pagePath(new URL(href, archiveUrl));
  try {
    const response = await fetch(`${goatcounterUrl}/counter/${encodeURIComponent(path)}.json`);
    // GoatCounter sends a zero count with HTTP 404 until a path has recorded visits.
    if (!response.ok && response.status !== 404) return;
    const { count } = await response.json();
    if (typeof count !== 'string' || !/^\d/.test(count)) return;
    const views = card.querySelector('.project-views');
    views.querySelector('.view-label').textContent = `${count} ${count === '1' ? 'view' : 'views'}`;
    views.hidden = false;
  } catch {
    // The archive stays usable if an ad blocker or network failure blocks the counter.
  }
}

const manifest = await loadProjects();
if (manifest) {
  const projects = manifest.map(project => ({ ...project, card: renderProject(project) }));
  list.append(...projects.map(({ card }) => card));
  const visibleCards = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      void showViews(target);
    }
  });
  for (const { card } of projects) visibleCards.observe(card);

  const years = [...new Set(projects.map(({ created }) => created.slice(0, 4)))];
  const tags = [...new Set(projects.flatMap(project => project.tags))].sort((a, b) => a.localeCompare(b));
  const selection = { year: '', tag: '' };

  function addChips(group, key, values) {
    if (!values.length) group.parentElement.hidden = true;
    for (const value of values) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'filter-chip';
      chip.dataset.value = value;
      chip.textContent = value;
      chip.addEventListener('click', () => {
        selection[key] = selection[key] === value ? '' : value;
        updateResults();
      });
      group.append(chip);
    }
  }

  function updateResults() {
    let matches = 0;
    for (const project of projects) {
      const match = (!selection.year || project.created.startsWith(selection.year)) &&
        (!selection.tag || project.tags.includes(selection.tag));
      project.card.hidden = !match;
      matches += Number(match);
    }
    for (const chip of yearFilters.children) chip.setAttribute('aria-pressed', String(chip.dataset.value === selection.year));
    for (const chip of tagFilters.children) chip.setAttribute('aria-pressed', String(chip.dataset.value === selection.tag));
    count.textContent = `${matches} ${matches === 1 ? 'project' : 'projects'}`;
    empty.hidden = matches > 0;
    clear.hidden = !(selection.year || selection.tag);
  }

  addChips(yearFilters, 'year', years);
  addChips(tagFilters, 'tag', tags);
  clear.addEventListener('click', () => {
    selection.year = '';
    selection.tag = '';
    updateResults();
    filters.querySelector('button')?.focus();
  });
  filters.hidden = !projects.length;
  if (!projects.length) empty.textContent = 'No projects yet.';
  updateResults();
}
