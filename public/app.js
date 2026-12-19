const grid = document.querySelector('#projects');
const status = document.querySelector('#status');
const filters = document.querySelector('#filters');
const search = document.querySelector('#search');
const submission = document.querySelector('#submission');
const submitDialog = document.querySelector('#submit-dialog');
const projectDialog = document.querySelector('#project-dialog');
const formStatus = document.querySelector('#form-status');
const marketSection = document.querySelector('#explore');
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const more = make('button', 'button button-outline more', 'Load more projects');
more.type = 'button';
more.hidden = true;
grid.after(more);

let category = '';
let examples = [];
let controller;
let offset = 0;
let optionsReady = false;

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

async function getJson(url, options) {
  const result = await fetch(url, options);
  const data = await result.json();
  if (!result.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

function cover(project) {
  const placeholder = make('div', 'cover cover-placeholder');
  const mark = make('img');
  mark.src = '/assets/mark.svg';
  mark.alt = '';
  placeholder.append(mark);
  if (!project.image) return placeholder;
  const image = make('img', 'cover');
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => image.replaceWith(placeholder), { once: true });
  image.src = project.image;
  return image;
}

function permalink(id) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('project', id);
  return url;
}

function priceText(project) {
  return project.price ? currency.format(project.price / 100) : 'Free to build';
}

function card(project) {
  const article = make('article', 'project');
  const body = make('div', 'project-body');
  const heading = make('h3');
  const title = make('a', 'title-button', project.title);
  title.href = permalink(project.id);
  title.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showProject(project);
  });
  heading.append(title);
  const foot = make('div', 'project-foot');
  foot.append(
    make('span', '', project.example ? 'Example project' : project.maker),
    make('strong', '', project.example ? 'Concept' : priceText(project))
  );
  body.append(
    make('p', 'meta', project.category), heading,
    make('p', 'description', project.description), foot
  );
  article.append(cover(project), body);
  return article;
}

function externalLink(label, url, className) {
  const link = make('a', className, label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function showProject(project) {
  document.querySelector('#project-title').textContent = project.title;
  const detail = document.querySelector('#project-detail');
  detail.replaceChildren(
    make('p', 'meta', project.example ? `${project.category} · Example project` : `${project.category} · ${project.license}`),
    cover(project),
    make('p', 'description', project.description)
  );
  if (project.example) {
    detail.append(make('p', '', 'This concept shows how a project listing looks. Published projects include public build files and a license.'));
  } else {
    detail.append(make('p', '', `By ${project.maker}`));
    const links = make('div', 'actions');
    links.append(externalLink('View open files', project.source, 'button button-dark'));
    if (project.checkout) {
      links.append(externalLink(`Buy from maker · ${priceText(project)}`, project.checkout, 'button button-outline'));
    }
    const share = make('button', 'button button-outline', 'Copy project link');
    share.type = 'button';
    share.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(permalink(project.id).href);
        share.textContent = 'Link copied';
      } catch {
        const field = make('input', 'share-url');
        field.type = 'url';
        field.readOnly = true;
        field.setAttribute('aria-label', 'Project link');
        field.value = permalink(project.id);
        share.replaceWith(field);
        field.select();
      }
    });
    links.append(share);
    detail.append(links);
  }
  history.replaceState(null, '', permalink(project.id));
  if (!projectDialog.open) projectDialog.showModal();
}

async function list({ append = false } = {}) {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  const q = search.value.trim().slice(0, 100);
  if (!append) {
    offset = 0;
    grid.replaceChildren();
  }
  grid.setAttribute('aria-busy', 'true');
  more.hidden = true;
  status.textContent = 'Loading projects…';

  const sampleMatches = examples.filter(project =>
    (!category || project.category === category) &&
    `${project.title} ${project.category} ${project.description}`.toLowerCase().includes(q.toLowerCase())
  );
  try {
    const params = new URLSearchParams({ category, q, offset });
    const { projects, more: hasMore } = await getJson(`/api/projects?${params}`, { signal });
    if (signal.aborted) return;
    offset += projects.length;
    const cards = projects.length || append ? projects : sampleMatches;
    grid.append(...cards.map(card));
    more.hidden = !hasMore;
    status.textContent = cards.length ? '' : 'No projects match your search.';
  } catch (error) {
    if (signal.aborted) return;
    if (!append) grid.append(...sampleMatches.map(card));
    more.hidden = !append;
    status.textContent = error.message;
  } finally {
    if (!signal.aborted) grid.removeAttribute('aria-busy');
  }
}

function setOptions(select, placeholder, choices) {
  select.replaceChildren(new Option(placeholder, '', true, true));
  select.options[0].disabled = true;
  choices.forEach(choice => select.add(new Option(choice, choice)));
}

async function initialize() {
  try {
    const options = await getJson('/api/options');
    examples = options.examples;
    setOptions(document.querySelector('#category'), 'Choose a category', options.categories);
    setOptions(document.querySelector('#license'), 'Choose a license', options.licenses);
    for (const label of ['All projects', ...options.categories]) {
      const filter = make('button', 'filter', label);
      filter.type = 'button';
      filter.setAttribute('aria-pressed', String(label === 'All projects'));
      filter.addEventListener('click', () => {
        category = label === 'All projects' ? '' : label;
        for (const option of filters.children) option.setAttribute('aria-pressed', String(option === filter));
        list();
      });
      filters.append(filter);
    }
    optionsReady = true;
    if (submitDialog.open) formStatus.textContent = '';
    list();
  } catch (error) {
    status.textContent = error.message;
  }

  const id = new URLSearchParams(location.search).get('project');
  if (id) {
    try {
      showProject(await getJson(`/api/projects/${encodeURIComponent(id)}`));
    } catch (error) {
      status.textContent = error.message;
    }
  }
}

for (const button of document.querySelectorAll('[data-submit]')) {
  button.addEventListener('click', () => {
    formStatus.textContent = optionsReady ? '' : 'Project options are loading. If this continues, reload the page.';
    submitDialog.showModal();
  });
}
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

projectDialog.addEventListener('close', () => {
  const url = new URL(location.href);
  url.searchParams.delete('project');
  history.replaceState(null, '', url);
});

submission.addEventListener('submit', async event => {
  event.preventDefault();
  const button = submission.querySelector('[type=submit]');
  button.disabled = true;
  formStatus.textContent = 'Publishing project…';
  try {
    const project = await getJson('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(submission))),
    });
    submission.reset();
    submitDialog.close();
    category = '';
    search.value = '';
    for (const [index, filter] of [...filters.children].entries()) filter.setAttribute('aria-pressed', String(index === 0));
    marketSection.scrollIntoView();
    list();
    showProject(project);
  } catch (error) {
    formStatus.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

let searchDelay;
search.addEventListener('input', () => {
  clearTimeout(searchDelay);
  searchDelay = setTimeout(() => list(), 180);
});
more.addEventListener('click', () => list({ append: true }));
initialize();
