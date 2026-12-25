const projectDialog = document.querySelector('#project-dialog');
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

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

function permalink(id) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('project', id);
  return url;
}

function priceText(project) {
  return project.price ? currency.format(project.price / 100) : 'Free to build';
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

projectDialog.addEventListener('close', () => {
  const url = new URL(location.href);
  url.searchParams.delete('project');
  history.replaceState(null, '', url);
});


const id = new URLSearchParams(location.search).get('project');
try {
  const catalog = document.querySelector('#project-dialog').dataset.catalog;
  const project = catalog
    ? (await getJson(catalog)).find(item => item.id === id)
    : await getJson('/api/projects/' + encodeURIComponent(id));
  if (!project) throw new Error('Project not found.');
  showProject(project);
} catch (error) {
  document.querySelector('#project-title').textContent = 'Shared project';
  document.querySelector('#project-detail').textContent = error.message;
  projectDialog.showModal();
}
