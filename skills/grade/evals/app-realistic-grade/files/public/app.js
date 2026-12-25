const list = document.getElementById('links');
const form = document.getElementById('add');
const status = document.getElementById('status');

function render(link) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = link.url;
  a.textContent = link.title;
  const tags = document.createElement('span');
  tags.className = 'tags';
  tags.textContent = link.tags.join(', ');
  const del = document.createElement('button');
  del.textContent = '×';
  del.addEventListener('click', async () => {
    await fetch(`/api/link/${link.id}`, { method: 'DELETE' });
    li.remove();
  });
  li.append(a, tags, del);
  list.append(li);
}

async function load() {
  const res = await fetch('/api/links');
  list.replaceChildren();
  (await res.json()).forEach(render);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const body = {
    url: data.get('url'),
    title: data.get('title'),
    tags: data.get('tags').split(',').map((t) => t.trim()).filter(Boolean),
  };
  const res = await fetch('/api/links', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) {
    status.textContent = (await res.json()).errors.join('; ');
    return;
  }
  status.textContent = 'Saved.';
  form.reset();
  render(await res.json());
});

load();
