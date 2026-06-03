/* ── STATE ── */
let notes = JSON.parse(localStorage.getItem('moodboard-notes') || '[]');
let editingId = null;
let deleteTargetId = null;

/* active filters */
let filters = { mood: 'all', energy: 'all', priority: 'all', favOnly: false };
let sortMode = 'newest';
let searchQuery = '';

/* form selections */
let selectedMood = '';
let selectedEnergy = '';
let selectedPriority = '';

/* ── UTILS ── */
const uid = () => '_' + Math.random().toString(36).slice(2, 9);

const fmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });

const save = () => localStorage.setItem('moodboard-notes', JSON.stringify(notes));

const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };

/* ── RENDER ── */
function render() {
  let list = [...notes];

  /* search */
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(n =>
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      (n.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }

  /* filters */
  if (filters.mood !== 'all')     list = list.filter(n => n.mood === filters.mood);
  if (filters.energy !== 'all')   list = list.filter(n => n.energy === filters.energy);
  if (filters.priority !== 'all') list = list.filter(n => n.priority === filters.priority);
  if (filters.favOnly)            list = list.filter(n => n.fav);

  /* sort */
  if (sortMode === 'newest')   list.sort((a,b) => b.created - a.created);
  if (sortMode === 'oldest')   list.sort((a,b) => a.created - b.created);
  if (sortMode === 'alpha')    list.sort((a,b) => a.title.localeCompare(b.title));
  if (sortMode === 'priority') list.sort((a,b) => (PRIORITY_RANK[b.priority]||0) - (PRIORITY_RANK[a.priority]||0));

  const grid = document.getElementById('notesGrid');
  const empty = document.getElementById('emptyState');

  grid.innerHTML = '';

  if (list.length === 0) {
    grid.style.display = 'none';
    empty.style.display = 'flex';
  } else {
    grid.style.display = 'grid';
    empty.style.display = 'none';
    list.forEach((n, i) => {
      const card = buildCard(n);
      card.style.animationDelay = (i * 40) + 'ms';
      grid.appendChild(card);
    });
  }

  /* stats */
  document.getElementById('totalCount').textContent = notes.length;
  document.getElementById('favCount').textContent = notes.filter(n => n.fav).length;
}

function buildCard(n) {
  const card = document.createElement('div');
  card.className = 'note-card';
  card.setAttribute('data-mood', n.mood || '');

  const tagsHtml = (n.tags || []).map(t => `<span class="card-tag">#${t}</span>`).join('');

  card.innerHTML = `
    <div class="card-top">
      <div class="card-title">${escHtml(n.title || 'Untitled')}</div>
      <button class="card-fav ${n.fav ? 'active' : ''}" data-id="${n.id}" title="Favourite">★</button>
    </div>
    ${n.content ? `<div class="card-content">${escHtml(n.content)}</div>` : ''}
    <div class="card-meta">
      ${n.mood     ? `<span class="badge badge-mood-${n.mood}">${moodLabel(n.mood)}</span>` : ''}
      ${n.energy   ? `<span class="badge badge-energy-${n.energy}">${energyLabel(n.energy)}</span>` : ''}
      ${n.priority ? `<span class="badge badge-priority-${n.priority}">${priorityLabel(n.priority)}</span>` : ''}
    </div>
    ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ''}
    <div class="card-footer">
      <span class="card-date">${fmt(n.created)}</span>
      <div class="card-actions">
        <button class="card-btn edit" data-id="${n.id}">Edit</button>
        <button class="card-btn del" data-id="${n.id}">Delete</button>
      </div>
    </div>
  `;

  /* events */
  card.querySelector('.card-fav').addEventListener('click', e => { e.stopPropagation(); toggleFav(n.id); });
  card.querySelector('.card-btn.edit').addEventListener('click', e => { e.stopPropagation(); openEdit(n.id); });
  card.querySelector('.card-btn.del').addEventListener('click', e => { e.stopPropagation(); openDelete(n.id); });

  return card;
}

/* ── LABELS ── */
const moodLabel     = m => ({ focus:'🔵 Focus', creative:'🟡 Creative', calm:'🟢 Calm', urgent:'🔴 Urgent', reflective:'🟣 Reflective' }[m] || m);
const energyLabel   = e => ({ high:'⚡ High', medium:'〜 Medium', low:'◌ Low' }[e] || e);
const priorityLabel = p => ({ high:'🔺 High', medium:'▸ Medium', low:'▿ Low' }[p] || p);

const escHtml = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/* ── CRUD ── */
function toggleFav(id) {
  const n = notes.find(x => x.id === id);
  if (n) { n.fav = !n.fav; save(); render(); }
}

function openEdit(id) {
  const n = notes.find(x => x.id === id);
  if (!n) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Edit Note';
  document.getElementById('noteTitle').value = n.title || '';
  document.getElementById('noteContent').value = n.content || '';
  document.getElementById('noteTags').value = (n.tags || []).join(', ');
  setMoodPick(n.mood || '');
  setEnergyPick(n.energy || '');
  setPriorityPick(n.priority || '');
  openModal();
}

function openDelete(id) {
  deleteTargetId = id;
  document.getElementById('deleteOverlay').style.display = 'flex';
  document.getElementById('deleteOverlay').classList.add('open');
}

document.getElementById('cancelDelete').addEventListener('click', () => {
  document.getElementById('deleteOverlay').style.display = 'none';
  deleteTargetId = null;
});

document.getElementById('confirmDelete').addEventListener('click', () => {
  notes = notes.filter(n => n.id !== deleteTargetId);
  save(); render();
  document.getElementById('deleteOverlay').style.display = 'none';
  deleteTargetId = null;
});

/* ── MODAL ── */
function openModal() {
  document.getElementById('modalOverlay').style.display = 'flex';
  setTimeout(() => document.getElementById('modalOverlay').classList.add('open'), 10);
  document.getElementById('noteTitle').focus();
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  setTimeout(() => document.getElementById('modalOverlay').style.display = 'none', 200);
  resetForm();
}

function resetForm() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'New Note';
  document.getElementById('noteTitle').value = '';
  document.getElementById('noteContent').value = '';
  document.getElementById('noteTags').value = '';
  setMoodPick('');
  setEnergyPick('');
  setPriorityPick('');
}

document.getElementById('openModal').addEventListener('click', () => { resetForm(); openModal(); });
document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelModal').addEventListener('click', closeModal);

document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
});

/* ── SAVE ── */
document.getElementById('saveNote').addEventListener('click', () => {
  const title = document.getElementById('noteTitle').value.trim();
  if (!title) { document.getElementById('noteTitle').focus(); return; }

  const tagsRaw = document.getElementById('noteTags').value;
  const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean);

  if (editingId) {
    const n = notes.find(x => x.id === editingId);
    if (n) {
      n.title = title;
      n.content = document.getElementById('noteContent').value.trim();
      n.mood = selectedMood;
      n.energy = selectedEnergy;
      n.priority = selectedPriority;
      n.tags = tags;
    }
  } else {
    notes.unshift({
      id: uid(),
      title,
      content: document.getElementById('noteContent').value.trim(),
      mood: selectedMood,
      energy: selectedEnergy,
      priority: selectedPriority,
      tags,
      fav: false,
      created: Date.now()
    });
  }

  save(); render(); closeModal();
});

/* ── PICKER HELPERS ── */
function setMoodPick(val) {
  selectedMood = val;
  document.querySelectorAll('#moodPicker .mpick').forEach(b => {
    b.classList.toggle('selected', b.dataset.m === val);
  });
}

function setEnergyPick(val) {
  selectedEnergy = val;
  document.querySelectorAll('#energyPicker .mpick').forEach(b => {
    b.classList.toggle('selected', b.dataset.e === val);
  });
}

function setPriorityPick(val) {
  selectedPriority = val;
  document.querySelectorAll('#priorityPicker .mpick').forEach(b => {
    b.classList.toggle('selected', b.dataset.p === val);
  });
}

document.querySelectorAll('#moodPicker .mpick').forEach(b => {
  b.addEventListener('click', () => setMoodPick(selectedMood === b.dataset.m ? '' : b.dataset.m));
});

document.querySelectorAll('#energyPicker .mpick').forEach(b => {
  b.addEventListener('click', () => setEnergyPick(selectedEnergy === b.dataset.e ? '' : b.dataset.e));
});

document.querySelectorAll('#priorityPicker .mpick').forEach(b => {
  b.addEventListener('click', () => setPriorityPick(selectedPriority === b.dataset.p ? '' : b.dataset.p));
});

/* ── SIDEBAR FILTERS ── */
document.querySelectorAll('#moodFilters .mood-btn').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('#moodFilters .mood-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    filters.mood = b.dataset.mood;
    updatePageTitle();
    render();
  });
});

document.querySelectorAll('#energyFilters .energy-btn').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('#energyFilters .energy-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    filters.energy = b.dataset.energy;
    render();
  });
});

document.querySelectorAll('#priorityFilters .energy-btn').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('#priorityFilters .energy-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    filters.priority = b.dataset.priority;
    render();
  });
});

document.getElementById('showAll').addEventListener('click', () => {
  filters.favOnly = false;
  document.getElementById('showAll').classList.add('active');
  document.getElementById('showFavorites').classList.remove('active');
  render();
});

document.getElementById('showFavorites').addEventListener('click', () => {
  filters.favOnly = true;
  document.getElementById('showFavorites').classList.add('active');
  document.getElementById('showAll').classList.remove('active');
  render();
});

/* ── SEARCH & SORT ── */
document.getElementById('searchInput').addEventListener('input', e => {
  searchQuery = e.target.value.trim();
  render();
});

document.getElementById('sortSelect').addEventListener('change', e => {
  sortMode = e.target.value;
  render();
});

/* ── PAGE TITLE ── */
function updatePageTitle() {
  const labels = { all: 'All Notes', focus: 'Focus', creative: 'Creative', calm: 'Calm', urgent: 'Urgent', reflective: 'Reflective' };
  const subs   = { all: 'Your thoughts, organized by feel', focus: 'Deep work & concentration', creative: 'Ideas & inspiration', calm: 'Gentle thoughts', urgent: 'High-priority items', reflective: 'Introspection & memory' };
  document.getElementById('pageTitle').textContent = labels[filters.mood] || filters.mood;
  document.getElementById('pageSub').textContent   = subs[filters.mood]  || '';
}

/* ── KEYBOARD ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('searchInput').focus();
  }
});

/* ── SEED DATA (first load) ── */
if (notes.length === 0) {
  notes = [
    { id: uid(), title: 'Welcome to Moodboard!', content: 'This is your mood-powered notes app. Add notes, pick a mood, energy level, and priority — then filter and sort to find exactly what you need.', mood: 'calm', energy: 'medium', priority: 'low', tags: ['intro'], fav: true, created: Date.now() - 5000 },
    { id: uid(), title: 'Project Deadline', content: 'Submit the final build by Friday. Check all edge cases, write tests, update README.', mood: 'urgent', energy: 'high', priority: 'high', tags: ['work', 'deadline'], fav: false, created: Date.now() - 60000 },
    { id: uid(), title: 'Creative Ideas Dump', content: 'Build a generative art tool. Explore WASM + canvas. Maybe a notes app with mood categorization 😄', mood: 'creative', energy: 'high', priority: 'medium', tags: ['ideas', 'code'], fav: false, created: Date.now() - 120000 },
    { id: uid(), title: 'Morning Reflection', content: 'Gratitude for small things. The chai was perfect today. Slow mornings are underrated.', mood: 'reflective', energy: 'low', priority: 'low', tags: ['journal'], fav: false, created: Date.now() - 200000 },
  ];
  save();
}

/* ── INIT ── */
render();