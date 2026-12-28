const menu = document.querySelector('.menu');
menu.addEventListener('click', () => {
  menu.ariaExpanded = String(menu.ariaExpanded !== 'true');
});
document.querySelector('header').addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.ariaExpanded === 'true') {
    menu.ariaExpanded = 'false';
    menu.focus();
  }
});
document.querySelector('nav').addEventListener('click', () => menu.ariaExpanded = 'false');

// Links from the homepage open the matching topic on the Research page.
const target = document.getElementById(location.hash.slice(1));
if (target?.matches('details')) target.open = true;

// "data-copy" copies the page's address, or the text of the element it names.
for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.textContent;
  const { copy } = button.dataset;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy ? document.querySelector(copy).textContent : location.href.split('#')[0]);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Unable to copy';
    }
    setTimeout(() => button.textContent = label, 2000);
  });
}

for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

// The photo strip and the gallery share one viewer.
const viewer = document.querySelector('#viewer');
const strip = document.querySelector('.gallery');
let photos = strip ? [...strip.querySelectorAll('img')] : [];
let current = Math.floor(photos.length / 2);

function centerStrip() {
  const button = photos[current]?.parentElement;
  if (strip?.contains(button)) {
    strip.scrollLeft = button.offsetLeft + (button.offsetWidth - strip.clientWidth) / 2;
  }
}
centerStrip();

function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const photo = photos[current];
  viewer.querySelector('img').src = photo.src;
  viewer.querySelector('span').textContent = photo.alt;
  if (!viewer.open) viewer.showModal();
}

for (const group of document.querySelectorAll('.gallery, .tiles')) {
  const images = [...group.querySelectorAll('img')];
  images.forEach((photo, index) => {
    photo.parentElement.addEventListener('click', () => {
      photos = images;
      showPhoto(index);
    });
  });
}
for (const control of viewer.querySelectorAll('[data-step]')) {
  control.addEventListener('click', () => showPhoto(current + Number(control.dataset.step)));
}
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(current - 1);
  if (event.key === 'ArrowRight') showPhoto(current + 1);
});
viewer.addEventListener('close', centerStrip);

const contact = document.querySelector('#contact');
const form = document.querySelector('#inquiry');
const status = form.querySelector('.status');
const confirmation = document.querySelector('#confirmation');
const submit = form.querySelector('[type=submit]');
const prompts = {
  General: 'How can we help?',
  Research: 'What research question would you like to explore together?',
  Products: 'Describe the hardware, quantity, and delivery timeline you have in mind.',
  Consulting: 'Tell us about your project, timeline, and where you need help.',
};
function updatePrompt() {
  form.elements.message.placeholder = prompts[form.elements.topic.value];
}
form.elements.topic.addEventListener('change', updatePrompt);
for (const button of document.querySelectorAll('[data-contact]')) {
  button.addEventListener('click', () => {
    menu.ariaExpanded = 'false';
    if (!submit.disabled) {
      confirmation.hidden = true;
      form.hidden = false;
      form.elements.topic.value = button.dataset.contact;
      updatePrompt();
    }
    contact.showModal();
  });
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  if (form.action.startsWith('mailto:')) {
    const { name, email, topic, message } = Object.fromEntries(new FormData(form));
    const subject = encodeURIComponent('Safety Glasses — ' + topic);
    const body = encodeURIComponent(`${message}\r\n\r\n${name}\r\n${email}`);
    location.href = `${form.action}?subject=${subject}&body=${body}`;
    return;
  }
  submit.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok || !result.received) {
      status.textContent = result.error || 'Unable to send your inquiry. Please try again.';
      return;
    }
    form.reset();
    form.hidden = true;
    status.textContent = '';
    confirmation.hidden = false;
    if (contact.open) confirmation.querySelector('button').focus();
  } catch {
    status.textContent = 'Unable to send your inquiry. Check your connection and try again.';
  } finally {
    submit.disabled = false;
  }
});

// Existing shared project links remain available outside the lab's product offering.
if (new URLSearchParams(location.search).has('project')) import('./shared-project.js');
