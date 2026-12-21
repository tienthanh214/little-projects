const form = document.getElementById('archive-filters');
const search = document.getElementById('search');
const year = document.getElementById('year');
const tag = document.getElementById('tag');
const list = document.getElementById('project-list');
const count = document.getElementById('result-count');
const empty = document.getElementById('empty-results');
const clear = document.getElementById('clear-filters');

const normalize = text => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const projects = [...list.children].map(card => {
  const date = card.querySelector('time').dateTime;
  const tags = [...card.querySelectorAll('.tag')].map(label => {
    const name = label.textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = label.className;
    button.textContent = name;
    button.addEventListener('click', () => {
      tag.value = tag.value === name ? '' : name;
      updateResults();
    });
    label.replaceWith(button);
    return { name, button };
  });
  return { card, date, title: normalize(card.querySelector('h2').textContent), tags };
});

projects.sort((a, b) => b.date.localeCompare(a.date));
for (const { card } of projects) list.append(card);

const years = [...new Set(projects.map(({ date }) => date.slice(0, 4)))];
const tags = [...new Set(projects.flatMap(project => project.tags.map(({ name }) => name)))];
for (const value of years) year.add(new Option(value, value));
for (const value of tags.sort((a, b) => a.localeCompare(b))) tag.add(new Option(value, value));

function updateResults() {
  const query = normalize(search.value);
  let matches = 0;
  for (const project of projects) {
    const match = project.title.includes(query) &&
      (!year.value || project.date.startsWith(year.value)) &&
      (!tag.value || project.tags.some(({ name }) => name === tag.value));
    project.card.hidden = !match;
    for (const { name, button } of project.tags) {
      button.setAttribute('aria-pressed', String(name === tag.value));
    }
    matches += Number(match);
  }
  count.textContent = `${matches} ${matches === 1 ? 'project' : 'projects'}`;
  empty.hidden = matches > 0;
  clear.hidden = !(search.value || year.value || tag.value);
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', updateResults);
clear.addEventListener('click', () => {
  form.reset();
  updateResults();
  search.focus();
});
form.hidden = false;
document.getElementById('archive-meta').hidden = false;
updateResults();
