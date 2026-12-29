import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  writeBatch,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAyv8RpueqqWo_4_EWvsBkig-FGxDAHfj0',
  authDomain: 'instagram-93e83.firebaseapp.com',
  projectId: 'instagram-93e83',
  storageBucket: 'instagram-93e83.firebasestorage.app',
  messagingSenderId: '1068452484989',
  appId: '1:1068452484989:web:d58539b84420ea671d5e14',
  measurementId: 'G-9XSECE15BG',
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);
const POSTS_COL = 'saveshelf_global_posts';
const STATE_DOC_REF = doc(db, 'saveshelf_global_meta', 'state');

const FAVORITES_KEY = 'saveshelf_light_favorites_v1';
const NOTES_KEY = 'saveshelf_light_notes_v1';
const DELETED_KEY = 'saveshelf_light_deleted_v1';
const CAT_COLORS = [
  '#b86b3a', '#5e6b4c', '#8c5a3c', '#c28b4e', '#6f7d5c',
  '#9e572b', '#7c6c5e', '#a67b5b', '#4f6d6a', '#6b4c35',
];

const state = {
  allItems: [],
  navMode: 'all',
  typeFilter: 'all',
  selectedCategory: '',
  selectedSubCategory: '',
  selectedCreator: '',
  categorySearch: '',
  showAllCategories: true,
  showAllCreators: false,
  creatorSearch: '',
  search: '',
  sortBy: 'newest',
  activeMonthKey: '',
  favorites: new Set(readStorageJson(FAVORITES_KEY, [])),
  notes: readStorageJson(NOTES_KEY, {}),
  deletedKeys: new Set(readStorageJson(DELETED_KEY, [])),
  activeModalItem: null,
  activeModalList: [],
  activeModalIndex: 0,
  activeBlobUrl: null,
  triedBlobFallback: false,
  cloudReady: false,
};

const els = {
  navAllBtn: document.getElementById('nav-all-btn'),
  navFavBtn: document.getElementById('nav-fav-btn'),
  countAll: document.getElementById('count-all'),
  countFavorites: document.getElementById('count-favorites'),
  categoryNavList: document.getElementById('category-nav-list'),
  subcategoryBar: document.getElementById('subcategory-bar'),
  sidebarFooter: document.getElementById('sidebar-footer'),
  searchInput: document.getElementById('search-input'),
  cloudStatus: document.getElementById('cloud-status'),
  jsonFileInput: document.getElementById('json-file-input'),
  viewTitle: document.getElementById('view-title'),
  resultCount: document.getElementById('result-count'),
  sortSelect: document.getElementById('sort-select'),
  creatorsStrip: document.getElementById('creators-strip'),
  toggleCreatorsBtn: document.getElementById('toggle-creators-btn'),
  allCreatorsPopover: document.getElementById('all-creators-popover'),
  creatorSearchInput: document.getElementById('creator-search-input'),
  allCreatorsGrid: document.getElementById('all-creators-grid'),
  fallbackBanner: document.getElementById('fallback-banner'),
  emptyState: document.getElementById('empty-state'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),
  libraryPanel: document.getElementById('library-panel'),
  timelineList: document.getElementById('timeline-list'),
  monthsContainer: document.getElementById('months-container'),
  loadMoreWrap: document.getElementById('load-more-wrap'),
  detailModal: document.getElementById('detail-modal'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  playerVideo: document.getElementById('player-video'),
  playerEmbed: document.getElementById('player-embed'),
  playerImage: document.getElementById('player-image'),
  playerCounter: document.getElementById('player-counter'),
  playerMuteBtn: document.getElementById('player-mute-btn'),
  playerFallback: document.getElementById('player-fallback'),
  playerWatchBtn: document.getElementById('player-watch-btn'),
  playerAvatar: document.getElementById('player-avatar'),
  modalAuthor: document.getElementById('modal-author'),
  playerFullname: document.getElementById('player-fullname'),
  modalMeta: document.getElementById('modal-meta'),
  modalCaption: document.getElementById('modal-caption'),
  playerPills: document.getElementById('player-pills'),
  modalAudioWrap: document.getElementById('modal-audio-wrap'),
  modalAudio: document.getElementById('modal-audio'),
  playerNoteBox: document.getElementById('player-note-box'),
  playerNoteToggleBtn: document.getElementById('player-note-toggle-btn'),
  playerCatBox: document.getElementById('player-category-box'),
  playerCatToggleBtn: document.getElementById('player-cat-toggle-btn'),
  playerCatSelect: document.getElementById('player-category-select'),
  playerCatCustom: document.getElementById('player-category-custom'),
  playerSaveCatBtn: document.getElementById('player-save-cat-btn'),
  modalNotes: document.getElementById('modal-notes'),
  modalFavBtn: document.getElementById('modal-fav-btn'),
  playerFavCircle: document.getElementById('player-fav-circle'),
  playerFavLabel: document.getElementById('player-fav-label'),
  playerPrevBtn: document.getElementById('player-prev-btn'),
  playerNextBtn: document.getElementById('player-next-btn'),
  playerDeleteBtn: document.getElementById('player-delete-btn'),
  modalSaveNoteBtn: document.getElementById('modal-save-note-btn'),
  modalOpenLink: document.getElementById('modal-open-link'),
};

function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setCloudBadge(text, mode) {
  if (!els.cloudStatus) return;
  els.cloudStatus.textContent = text;
  els.cloudStatus.classList.remove('synced', 'error');
  if (mode) els.cloudStatus.classList.add(mode);
}

function sanitizeDocId(rawKey) {
  return String(rawKey).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

async function persistGlobalMeta() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(state.favorites)));
    localStorage.setItem(NOTES_KEY, JSON.stringify(state.notes));
    localStorage.setItem(DELETED_KEY, JSON.stringify(Array.from(state.deletedKeys)));
  } catch {
    // ignore localStorage errors
  }

  try {
    await setDoc(
      STATE_DOC_REF,
      {
        favorites: Array.from(state.favorites),
        notes: state.notes,
        deletedKeys: Array.from(state.deletedKeys),
        updatedAt: Date.now(),
      },
      { merge: true },
    );
    setCloudBadge('Firebase Synced', 'synced');
  } catch {
    setCloudBadge('Local Only (Firestore rules)', 'error');
  }
}

async function seedPostsToFirebase(items) {
  const CHUNK_SIZE = 100;
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = items.slice(i, i + CHUNK_SIZE);
    for (const item of slice) {
      const ref = doc(db, POSTS_COL, sanitizeDocId(item.key));
      batch.set(ref, item);
    }
    await batch.commit();
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

function formatDuration(sec) {
  if (typeof sec !== 'number' || sec <= 0) return '';
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function formatShortDate(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatFullDate(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getMonthMeta(ms) {
  if (!ms) return { key: 'unknown', label: 'Undated', shortLabel: 'Undated', year: '' };
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return { key: 'unknown', label: 'Undated', shortLabel: 'Undated', year: '' };
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return {
    key: `${y}-${m}`,
    label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    shortLabel: d.toLocaleDateString('en-US', { month: 'short' }),
    year: String(y),
  };
}

function normalizeDataset(rawArray) {
  if (!Array.isArray(rawArray)) return [];
  return rawArray
    .filter((item) => item && typeof item.url === 'string' && !item.removed)
    .map((item) => {
      const rawCat = item.category || 'Uncategorized';
      const parts = String(rawCat).split('›').map((s) => s.trim());
      const topCategory = parts[0] || 'Uncategorized';
      const subCategory = parts[1] || topCategory;
      const rawCaption = (item.caption || '').trim();
      const rawAcc = (item.accCaption || '').trim();
      const isGenericAlt = /^(Photo by|Photo shared by|May be an image)/i.test(rawAcc);
      const cleanCaption = rawCaption || (!isGenericAlt ? rawAcc : '');
      const key = item.key || item.id || item.code || item.url;
      return {
        key,
        url: item.url,
        code: item.code || '',
        type: (item.type || 'post').toLowerCase(),
        author: item.author || 'unknown',
        authorName: item.authorName || '',
        caption: cleanCaption,
        audio: item.audio || '',
        hashtags: Array.isArray(item.hashtags) ? item.hashtags : [],
        likeCount: typeof item.likeCount === 'number' ? item.likeCount : 0,
        duration: typeof item.duration === 'number' ? item.duration : 0,
        takenAt: typeof item.takenAt === 'number' ? item.takenAt : 0,
        savedRank: typeof item.savedRank === 'number' ? item.savedRank : 0,
        thumbUrl: item.thumbUrl || item.imageUrl || '',
        videoUrl: item.videoUrl || '',
        category: rawCat,
        topCategory,
        subCategory,
      };
    })
    .filter((item) => !state.deletedKeys.has(item.key));
}

function getFilteredItems() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.allItems.filter((item) => {
    if (state.navMode === 'favorites' && !state.favorites.has(item.key)) return false;
    if (state.typeFilter === 'reel' && item.type !== 'reel') return false;
    if (state.typeFilter === 'post' && item.type === 'reel') return false;
    if (state.selectedCategory && item.topCategory !== state.selectedCategory) return false;
    if (state.selectedSubCategory && item.subCategory !== state.selectedSubCategory) return false;
    if (state.selectedCreator && item.author !== state.selectedCreator) return false;

    if (q) {
      const note = (state.notes[item.key] || '').toLowerCase();
      const hay = [
        item.caption,
        item.author,
        item.authorName,
        item.category,
        item.audio,
        item.code,
        note,
        ...item.hashtags,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (state.sortBy === 'newest') {
    sorted.sort((a, b) => b.takenAt - a.takenAt);
  } else if (state.sortBy === 'oldest') {
    sorted.sort((a, b) => a.takenAt - b.takenAt);
  } else if (state.sortBy === 'likes') {
    sorted.sort((a, b) => b.likeCount - a.likeCount);
  } else {
    sorted.sort((a, b) => (b.savedRank || b.takenAt) - (a.savedRank || a.takenAt));
  }
  return sorted;
}

function renderSidebar() {
  const items = state.allItems;
  const reelsCount = items.filter((i) => i.type === 'reel').length;
  const favCount = items.filter((i) => state.favorites.has(i.key)).length;

  els.countAll.textContent = items.length;
  els.countFavorites.textContent = favCount;
  els.sidebarFooter.textContent = `· ${reelsCount} reels`;

  els.navAllBtn.classList.toggle('active', state.navMode === 'all' && !state.selectedCategory);
  els.navFavBtn.classList.toggle('active', state.navMode === 'favorites' && !state.selectedCategory);

  const catMap = new Map();
  for (const item of items) {
    catMap.set(item.topCategory, (catMap.get(item.topCategory) || 0) + 1);
  }

  const allCats = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);
  els.categoryNavList.innerHTML = '';

  allCats.forEach(([catName, count], idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-pill${state.selectedCategory === catName ? ' active' : ''}`;
    const color = CAT_COLORS[idx % CAT_COLORS.length];
    btn.innerHTML = `
      <span class="cat-pill-dot" style="background:${color}"></span>
      <span>${escapeHtml(catName)}</span>
      <span class="cat-pill-count">${count}</span>
    `;
    btn.addEventListener('click', () => {
      const next = state.selectedCategory === catName ? '' : catName;
      state.selectedCategory = next;
      state.selectedSubCategory = '';
      state.navMode = 'all';
      renderAll();
    });
    els.categoryNavList.appendChild(btn);
  });

  renderSubcategories();
}

function renderSubcategories() {
  if (!state.selectedCategory) {
    els.subcategoryBar.classList.add('hidden');
    els.subcategoryBar.innerHTML = '';
    return;
  }

  const subMap = new Map();
  for (const item of state.allItems) {
    if (item.topCategory !== state.selectedCategory) continue;
    if (item.subCategory && item.subCategory !== item.topCategory) {
      subMap.set(item.subCategory, (subMap.get(item.subCategory) || 0) + 1);
    }
  }

  if (subMap.size === 0) {
    els.subcategoryBar.classList.add('hidden');
    els.subcategoryBar.innerHTML = '';
    return;
  }

  els.subcategoryBar.classList.remove('hidden');
  els.subcategoryBar.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `subcat-pill${!state.selectedSubCategory ? ' active' : ''}`;
  allBtn.textContent = `All ${state.selectedCategory}`;
  allBtn.addEventListener('click', () => {
    state.selectedSubCategory = '';
    renderAll();
  });
  els.subcategoryBar.appendChild(allBtn);

  const sortedSubs = Array.from(subMap.entries()).sort((a, b) => b[1] - a[1]);
  for (const [subName, count] of sortedSubs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `subcat-pill${state.selectedSubCategory === subName ? ' active' : ''}`;
    btn.innerHTML = `<span>${escapeHtml(subName)}</span><span style="opacity:0.7">${count}</span>`;
    btn.addEventListener('click', () => {
      state.selectedSubCategory = state.selectedSubCategory === subName ? '' : subName;
      renderAll();
    });
    els.subcategoryBar.appendChild(btn);
  }
}

function renderCreators() {
  const map = new Map();
  for (const item of state.allItems) {
    const prev = map.get(item.author);
    if (prev) {
      prev.count += 1;
      if (!prev.thumb && item.thumbUrl) prev.thumb = item.thumbUrl;
    } else {
      map.set(item.author, { author: item.author, count: 1, thumb: item.thumbUrl });
    }
  }

  const sorted = Array.from(map.values()).sort((a, b) => b.count - a.count);
  const topCreators = sorted.slice(0, 15);

  els.toggleCreatorsBtn.textContent = state.showAllCreators
    ? 'Close'
    : `Show all ${sorted.length}`;
  els.creatorsStrip.innerHTML = '';

  for (const c of topCreators) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `creator-item${state.selectedCreator === c.author ? ' active' : ''}`;
    btn.innerHTML = `
      <span class="creator-ring">
        <span class="creator-inner">
          ${
            c.thumb
              ? `<img src="${escapeAttr(c.thumb)}" alt="${escapeAttr(c.author)}" referrerpolicy="no-referrer" loading="lazy" />`
              : escapeHtml(c.author.slice(0, 2))
          }
        </span>
      </span>
      <span class="creator-handle">${escapeHtml(c.author)}</span>
      <span class="creator-saved-count">${c.count} saved</span>
    `;

    const img = btn.querySelector('img');
    if (img) {
      img.addEventListener('error', () => {
        img.replaceWith(document.createTextNode(c.author.slice(0, 2).toUpperCase()));
      });
    }

    btn.addEventListener('click', () => {
      state.selectedCreator = state.selectedCreator === c.author ? '' : c.author;
      state.showAllCreators = false;
      renderAll();
    });

    els.creatorsStrip.appendChild(btn);
  }

  // Last circle: "Show all" button
  if (sorted.length > 15) {
    const showAllBtn = document.createElement('button');
    showAllBtn.type = 'button';
    showAllBtn.className = 'creator-item';
    showAllBtn.innerHTML = `
      <span class="creator-showall-ring">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      </span>
      <span class="creator-handle">Show all</span>
      <span class="creator-saved-count">${sorted.length} creators</span>
    `;
    showAllBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.showAllCreators = !state.showAllCreators;
      renderCreatorsPopover(sorted);
    });
    els.creatorsStrip.appendChild(showAllBtn);
  }

  renderCreatorsPopover(sorted);
}

function renderCreatorsPopover(sortedCreators) {
  els.allCreatorsPopover.classList.toggle('hidden', !state.showAllCreators);
  if (!state.showAllCreators) return;

  const q = state.creatorSearch.trim().toLowerCase();
  const filtered = q
    ? sortedCreators.filter((c) => c.author.toLowerCase().includes(q))
    : sortedCreators;

  els.allCreatorsGrid.innerHTML = '';
  for (const c of filtered) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `all-creator-row${state.selectedCreator === c.author ? ' active' : ''}`;
    row.innerHTML = `
      <span class="all-creator-left">
        <span class="all-creator-avatar">
          <span class="all-creator-avatar-inner">
            ${
              c.thumb
                ? `<img src="${escapeAttr(c.thumb)}" alt="${escapeAttr(c.author)}" referrerpolicy="no-referrer" loading="lazy" />`
                : escapeHtml(c.author.slice(0, 1).toUpperCase())
            }
          </span>
        </span>
        <span class="all-creator-handle">@${escapeHtml(c.author)}</span>
      </span>
      <span class="all-creator-count">${c.count}</span>
    `;

    const img = row.querySelector('img');
    if (img) {
      img.addEventListener('error', () => {
        img.replaceWith(document.createTextNode(c.author.slice(0, 1).toUpperCase()));
      });
    }

    row.addEventListener('click', () => {
      state.selectedCreator = state.selectedCreator === c.author ? '' : c.author;
      state.showAllCreators = false;
      renderAll();
    });

    els.allCreatorsGrid.appendChild(row);
  }
}

function renderLibrary() {
  const filtered = getFilteredItems();

  if (state.selectedCategory && state.selectedSubCategory) {
    els.viewTitle.textContent = `${state.selectedCategory} › ${state.selectedSubCategory}`;
  } else if (state.selectedCategory) {
    els.viewTitle.textContent = state.selectedCategory;
  } else if (state.navMode === 'favorites') {
    els.viewTitle.textContent = 'Favorites';
  } else if (state.selectedCreator) {
    els.viewTitle.textContent = `@${state.selectedCreator}`;
  } else {
    els.viewTitle.textContent = 'All saved';
  }
  els.resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'post' : 'posts'}`;

  const showEmpty = state.allItems.length > 0 && filtered.length === 0;
  els.emptyState.classList.toggle('hidden', !showEmpty);
  els.libraryPanel.classList.toggle('hidden', filtered.length === 0);
  els.loadMoreWrap.classList.add('hidden');

  const groups = new Map();
  for (const item of filtered) {
    const meta = getMonthMeta(item.takenAt);
    if (!groups.has(meta.key)) {
      groups.set(meta.key, { meta, items: [] });
    }
    groups.get(meta.key).items.push(item);
  }

  const orderedGroups = Array.from(groups.values());
  if (!state.activeMonthKey && orderedGroups.length > 0) {
    state.activeMonthKey = orderedGroups[0].meta.key;
  }

  els.timelineList.innerHTML = '';
  for (const g of orderedGroups) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `timeline-btn${state.activeMonthKey === g.meta.key ? ' active' : ''}`;
    btn.innerHTML = `
      <span>${escapeHtml(g.meta.shortLabel)}<br><small style="color:var(--text-muted)">${escapeHtml(g.meta.year)}</small></span>
      <span>${g.items.length}</span>
    `;
    btn.addEventListener('click', () => {
      state.activeMonthKey = g.meta.key;
      const target = document.getElementById(`month-${g.meta.key}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderLibrary();
    });
    els.timelineList.appendChild(btn);
  }

  const allCategoryOptions = Array.from(
    new Set(state.allItems.map((i) => i.category).filter(Boolean)),
  ).sort();

  els.monthsContainer.innerHTML = '';
  for (const g of orderedGroups) {
    const section = document.createElement('section');
    section.id = `month-${g.meta.key}`;
    section.innerHTML = `
      <div class="month-heading">
        <h2>${escapeHtml(g.meta.label)}</h2>
        <span>${g.items.length} ${g.items.length === 1 ? 'post' : 'posts'}</span>
      </div>
      <div class="cards-grid"></div>
    `;

    const grid = section.querySelector('.cards-grid');
    for (const item of g.items) {
      const card = document.createElement('article');
      card.className = 'reel-card';

      const dur = formatDuration(item.duration);
      const topLeft = dur ? `&#9654; ${dur}` : escapeHtml(item.type.toUpperCase());
      const topRight = formatShortDate(item.takenAt);
      const dotColor = CAT_COLORS[item.author.charCodeAt(0) % CAT_COLORS.length];

      card.innerHTML = `
        ${item.thumbUrl ? `<img class="reel-thumb" src="${escapeAttr(item.thumbUrl)}" alt="${escapeAttr(item.author)}" referrerpolicy="no-referrer" loading="lazy" />` : ''}
        <div class="reel-overlay">
          <div class="reel-top">
            <span class="reel-duration">${topLeft}</span>
            <span>${escapeHtml(topRight)}</span>
          </div>
          <div class="reel-bottom">
            <div class="reel-author-row">
              <span class="reel-author-dot" style="background:${dotColor}">${escapeHtml(item.author.slice(0, 1))}</span>
              <span class="reel-author-name">${escapeHtml(item.author)}</span>
            </div>
            <p class="reel-caption${item.caption ? '' : ' muted'}">
              ${escapeHtml(item.caption || 'No caption')}
            </p>
            <select class="reel-cat-select" aria-label="Change category">
              ${allCategoryOptions
                .map(
                  (cat) =>
                    `<option value="${escapeAttr(cat)}"${cat === item.category ? ' selected' : ''}>${escapeHtml(
                      cat.includes('›') ? cat.split('›').slice(1).join('›').trim() : cat,
                    )}</option>`,
                )
                .join('')}
              <option value="__custom__">+ Custom category...</option>
            </select>
          </div>
        </div>
      `;

      const catSelect = card.querySelector('.reel-cat-select');
      catSelect.addEventListener('click', (e) => e.stopPropagation());
      catSelect.addEventListener('change', (e) => {
        e.stopPropagation();
        let nextCategory = catSelect.value;
        if (nextCategory === '__custom__') {
          const typed = window.prompt('Enter category (e.g. Travel › Spiti):', item.category);
          if (!typed || !typed.trim()) {
            catSelect.value = item.category;
            return;
          }
          nextCategory = typed.trim();
        }
        void updateItemCategory(item, nextCategory);
      });

      const img = card.querySelector('img.reel-thumb');
      if (img) {
        img.addEventListener('error', () => img.remove());
      }

      card.addEventListener('click', () => openModal(item, filtered));
      grid.appendChild(card);
    }

    els.monthsContainer.appendChild(section);
  }
}

function openModal(item, list = getFilteredItems()) {
  state.activeModalList = list;
  state.activeModalIndex = Math.max(0, list.findIndex((x) => x.key === item.key));
  renderModalItem(item);
  els.detailModal.classList.remove('hidden');
}

function renderModalItem(item) {
  state.activeModalItem = item;
  const isFav = state.favorites.has(item.key);
  const total = state.activeModalList.length || 1;

  els.playerCounter.textContent = `${state.activeModalIndex + 1} of ${total}`;
  els.playerPrevBtn.disabled = state.activeModalIndex <= 0;
  els.playerNextBtn.disabled = state.activeModalIndex >= total - 1;

  els.playerAvatar.textContent = item.author.slice(0, 1);
  els.modalAuthor.textContent = `@${item.author}`;
  els.playerFullname.textContent = item.authorName || '';
  els.modalCaption.textContent = item.caption || 'No caption saved.';
  els.modalMeta.textContent = formatFullDate(item.takenAt) || item.code;

  const pills = [
    `<span class="player-pill">${escapeHtml(item.subCategory)}</span>`,
    item.topCategory !== item.subCategory
      ? `<span class="player-pill secondary">${escapeHtml(item.topCategory)}</span>`
      : '',
  ].filter(Boolean);
  els.playerPills.innerHTML = pills.join('');

  if (item.audio) {
    els.modalAudioWrap.classList.remove('hidden');
    els.modalAudio.textContent = item.audio;
  } else {
    els.modalAudioWrap.classList.add('hidden');
  }

  if (state.activeBlobUrl) {
    URL.revokeObjectURL(state.activeBlobUrl);
    state.activeBlobUrl = null;
  }
  state.triedBlobFallback = false;

  els.playerImage.classList.add('hidden');
  els.playerEmbed.classList.add('hidden');
  els.playerEmbed.src = 'about:blank';
  els.playerFallback.classList.add('hidden');
  els.playerWatchBtn.href = item.url;
  els.playerVideo.classList.add('hidden');

  if (item.videoUrl) {
    els.playerVideo.muted = true;
    els.playerVideo.src = item.videoUrl;
    els.playerVideo.poster = item.thumbUrl || '';
    els.playerVideo.classList.remove('hidden');
    els.playerMuteBtn.classList.remove('hidden');
    updateMuteIcon();
    els.playerVideo.play().catch(() => undefined);
  } else if (item.thumbUrl) {
    els.playerVideo.pause();
    els.playerMuteBtn.classList.add('hidden');
    els.playerImage.src = item.thumbUrl;
    els.playerImage.classList.remove('hidden');
  } else {
    els.playerVideo.pause();
    els.playerMuteBtn.classList.add('hidden');
    els.playerFallback.classList.remove('hidden');
  }

  els.playerNoteBox.classList.add('hidden');
  els.playerCatBox.classList.add('hidden');
  els.playerCatCustom.value = '';
  populateCategorySelect(item.category);
  els.modalNotes.value = state.notes[item.key] || '';
  els.playerFavCircle.classList.toggle('fav-active', isFav);
  els.playerFavLabel.textContent = isFav ? 'Favorited' : 'Favorite';
  els.modalOpenLink.href = item.url;
}

function updateMuteIcon() {
  const muted = els.playerVideo.muted;
  els.playerMuteBtn.title = muted ? 'Unmute' : 'Mute';
  els.playerMuteBtn.innerHTML = muted
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

function populateCategorySelect(currentCategory) {
  const uniqueCats = Array.from(new Set(state.allItems.map((i) => i.category).filter(Boolean))).sort();
  if (currentCategory && !uniqueCats.includes(currentCategory)) {
    uniqueCats.unshift(currentCategory);
  }
  els.playerCatSelect.innerHTML = uniqueCats
    .map((cat) => `<option value="${escapeAttr(cat)}">${escapeHtml(cat)}</option>`)
    .join('');
  if (currentCategory) {
    els.playerCatSelect.value = currentCategory;
  }
}

async function updateItemCategory(item, nextCategory) {
  const parts = nextCategory.split('›').map((s) => s.trim());
  item.category = nextCategory;
  item.topCategory = parts[0] || 'Uncategorized';
  item.subCategory = parts[1] || item.topCategory;

  if (state.activeModalItem?.key === item.key) {
    renderModalItem(item);
  }
  renderAll();

  try {
    setCloudBadge('Saving category...', null);
    await setDoc(doc(db, POSTS_COL, sanitizeDocId(item.key)), item, { merge: true });
    setCloudBadge('Firebase Synced', 'synced');
  } catch {
    setCloudBadge('Local Only (Firestore rules)', 'error');
  }
}

function closeModal() {
  els.playerVideo.pause();
  els.playerEmbed.src = 'about:blank';
  if (state.activeBlobUrl) {
    URL.revokeObjectURL(state.activeBlobUrl);
    state.activeBlobUrl = null;
  }
  els.detailModal.classList.add('hidden');
  state.activeModalItem = null;
}

async function deleteActiveItem() {
  const item = state.activeModalItem;
  if (!item) return;

  state.deletedKeys.add(item.key);
  state.favorites.delete(item.key);
  delete state.notes[item.key];
  state.allItems = state.allItems.filter((x) => x.key !== item.key);
  state.activeModalList = state.activeModalList.filter((x) => x.key !== item.key);

  if (state.activeModalList.length === 0) {
    closeModal();
  } else {
    if (state.activeModalIndex >= state.activeModalList.length) {
      state.activeModalIndex = state.activeModalList.length - 1;
    }
    renderModalItem(state.activeModalList[state.activeModalIndex]);
  }

  renderAll();

  try {
    await deleteDoc(doc(db, POSTS_COL, sanitizeDocId(item.key)));
  } catch {
    // ignore if Firestore rules disallow
  }
  await persistGlobalMeta();
}

function renderAll() {
  renderSidebar();
  renderCreators();
  renderLibrary();
}

function exportCsv() {
  const items = getFilteredItems();
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ['URL', 'Type', 'Author', 'Category', 'Likes', 'Date', 'Caption', 'Note'];
  const rows = items.map((i) => [
    i.url,
    i.type,
    i.author,
    i.category,
    i.likeCount,
    formatFullDate(i.takenAt),
    i.caption,
    state.notes[i.key] || '',
  ]);
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `saveshelf-export-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Event listeners
els.navAllBtn.addEventListener('click', () => {
  state.navMode = 'all';
  state.selectedCategory = '';
  state.selectedSubCategory = '';
  renderAll();
});

els.navFavBtn.addEventListener('click', () => {
  state.navMode = 'favorites';
  state.selectedCategory = '';
  state.selectedSubCategory = '';
  renderAll();
});

els.toggleCreatorsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  state.showAllCreators = !state.showAllCreators;
  renderCreators();
  if (state.showAllCreators) {
    setTimeout(() => els.creatorSearchInput.focus(), 30);
  }
});

els.creatorSearchInput.addEventListener('input', (e) => {
  state.creatorSearch = e.target.value;
  renderCreators();
});

els.allCreatorsPopover.addEventListener('click', (e) => {
  e.stopPropagation();
});

document.addEventListener('click', () => {
  if (state.showAllCreators) {
    state.showAllCreators = false;
    renderCreators();
  }
});

document.querySelectorAll('[data-type]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-type]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.typeFilter = btn.getAttribute('data-type');
    renderLibrary();
  });
});

els.sortSelect.addEventListener('change', (e) => {
  state.sortBy = e.target.value;
  renderLibrary();
});

let searchTimer = null;
els.searchInput.addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = e.target.value;
    renderLibrary();
  }, 180);
});

document.addEventListener('keydown', (e) => {
  if (
    e.key === '/' &&
    document.activeElement?.tagName !== 'INPUT' &&
    document.activeElement?.tagName !== 'TEXTAREA'
  ) {
    e.preventDefault();
    els.searchInput.focus();
  }
  if (els.detailModal.classList.contains('hidden')) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'ArrowUp' && state.activeModalIndex > 0) {
    e.preventDefault();
    state.activeModalIndex -= 1;
    renderModalItem(state.activeModalList[state.activeModalIndex]);
  }
  if (e.key === 'ArrowDown' && state.activeModalIndex < state.activeModalList.length - 1) {
    e.preventDefault();
    state.activeModalIndex += 1;
    renderModalItem(state.activeModalList[state.activeModalIndex]);
  }
});

els.resetFiltersBtn.addEventListener('click', () => {
  state.navMode = 'all';
  state.typeFilter = 'all';
  state.selectedCategory = '';
  state.selectedSubCategory = '';
  state.selectedCreator = '';
  state.search = '';
  els.searchInput.value = '';
  document.querySelectorAll('[data-type]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-type') === 'all');
  });
  renderAll();
});

els.modalCloseBtn.addEventListener('click', closeModal);
els.detailModal.addEventListener('click', (e) => {
  if (e.target === els.detailModal) closeModal();
});

els.playerMuteBtn.addEventListener('click', () => {
  els.playerVideo.muted = !els.playerVideo.muted;
  updateMuteIcon();
});

els.playerVideo.addEventListener('error', async () => {
  const item = state.activeModalItem;
  if (els.playerVideo.error) {
    console.warn('[SaveShelf] Video error:', els.playerVideo.error.code, els.playerVideo.error.message);
  }
  if (item?.videoUrl && !state.triedBlobFallback) {
    state.triedBlobFallback = true;
    try {
      const res = await fetch(item.videoUrl, { referrerPolicy: 'no-referrer' });
      if (res.ok) {
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        state.activeBlobUrl = blobUrl;
        els.playerVideo.src = blobUrl;
        els.playerVideo.play().catch(() => undefined);
        return;
      }
    } catch {
      // fall through to Instagram embed
    }
  }

  els.playerVideo.classList.add('hidden');
  els.playerMuteBtn.classList.add('hidden');

  if (item?.code) {
    const pathType = item.type === 'reel' ? 'reel' : 'p';
    els.playerEmbed.src = `https://www.instagram.com/${pathType}/${encodeURIComponent(item.code)}/embed/`;
    els.playerEmbed.classList.remove('hidden');
    return;
  }

  if (item?.thumbUrl) {
    els.playerImage.src = item.thumbUrl;
    els.playerImage.classList.remove('hidden');
  }
  els.playerFallback.classList.remove('hidden');
});

els.playerPrevBtn.addEventListener('click', () => {
  if (state.activeModalIndex > 0) {
    state.activeModalIndex -= 1;
    renderModalItem(state.activeModalList[state.activeModalIndex]);
  }
});

els.playerNextBtn.addEventListener('click', () => {
  if (state.activeModalIndex < state.activeModalList.length - 1) {
    state.activeModalIndex += 1;
    renderModalItem(state.activeModalList[state.activeModalIndex]);
  }
});

els.playerNoteToggleBtn.addEventListener('click', () => {
  els.playerCatBox.classList.add('hidden');
  els.playerNoteBox.classList.toggle('hidden');
  if (!els.playerNoteBox.classList.contains('hidden')) {
    els.modalNotes.focus();
  }
});

els.playerCatToggleBtn.addEventListener('click', () => {
  els.playerNoteBox.classList.add('hidden');
  els.playerCatBox.classList.toggle('hidden');
});

els.playerSaveCatBtn.addEventListener('click', () => {
  const item = state.activeModalItem;
  if (!item) return;

  const customVal = els.playerCatCustom.value.trim();
  const nextCategory = customVal || els.playerCatSelect.value || 'Uncategorized';
  els.playerCatBox.classList.add('hidden');
  void updateItemCategory(item, nextCategory);
});

els.modalFavBtn.addEventListener('click', () => {
  if (!state.activeModalItem) return;
  const key = state.activeModalItem.key;
  if (state.favorites.has(key)) state.favorites.delete(key);
  else state.favorites.add(key);
  const isFav = state.favorites.has(key);
  els.playerFavCircle.classList.toggle('fav-active', isFav);
  els.playerFavLabel.textContent = isFav ? 'Favorited' : 'Favorite';
  renderSidebar();
  void persistGlobalMeta();
});

els.modalSaveNoteBtn.addEventListener('click', () => {
  if (!state.activeModalItem) return;
  const text = els.modalNotes.value.trim();
  if (text) state.notes[state.activeModalItem.key] = text;
  else delete state.notes[state.activeModalItem.key];
  els.playerNoteBox.classList.add('hidden');
  void persistGlobalMeta();
});

els.playerDeleteBtn.addEventListener('click', () => {
  void deleteActiveItem();
});

els.jsonFileInput?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = normalizeDataset(JSON.parse(text));
    state.allItems = parsed;
    els.fallbackBanner.classList.add('hidden');
    renderAll();
    try {
      setCloudBadge('Syncing to Firebase...', null);
      await seedPostsToFirebase(parsed);
      setCloudBadge('Firebase Synced', 'synced');
    } catch {
      setCloudBadge('Local Only (Firestore rules)', 'error');
    }
  } catch {
    alert('Invalid JSON file.');
  }
});

async function init() {
  let seededComplete = false;

  // 1. Load global metadata (favorites, notes, deletedKeys) from Firestore
  try {
    const metaSnap = await getDoc(STATE_DOC_REF);
    if (metaSnap.exists()) {
      const meta = metaSnap.data();
      if (Array.isArray(meta.favorites)) state.favorites = new Set(meta.favorites);
      if (meta.notes && typeof meta.notes === 'object') state.notes = meta.notes;
      if (Array.isArray(meta.deletedKeys)) state.deletedKeys = new Set(meta.deletedKeys);
      seededComplete = Boolean(meta.seededComplete);
    }
  } catch {
    // Fallback to localStorage values already loaded
  }

  // 2. Load existing posts from Firestore
  const cloudByKey = new Map();
  let firestoreReachable = false;
  try {
    const snap = await getDocs(collection(db, POSTS_COL));
    firestoreReachable = true;
    for (const d of snap.docs) {
      const item = d.data();
      if (item && item.key && !state.deletedKeys.has(item.key)) {
        cloudByKey.set(item.key, item);
      }
    }
  } catch {
    setCloudBadge('Local Only (Firestore rules)', 'error');
  }

  if (cloudByKey.size > 0 && seededComplete) {
    const items = Array.from(cloudByKey.values());
    const needsVideoEnrich = items.some((i) => i.type === 'reel' && !i.videoUrl);
    if (!needsVideoEnrich) {
      state.allItems = items;
      state.cloudReady = true;
      setCloudBadge('Firebase Synced', 'synced');
      els.fallbackBanner.classList.add('hidden');
      renderAll();
      return;
    }
  }

  // 3. Load ./reels-organiser-posts.json to fill any missing items or videoUrls
  try {
    const res = await fetch('./reels-organiser-posts.json');
    if (!res.ok) throw new Error('Fetch failed');
    const data = await res.json();
    const localItems = normalizeDataset(data);

    const itemsToSync = [];
    for (const localItem of localItems) {
      const existing = cloudByKey.get(localItem.key);
      if (!existing) {
        cloudByKey.set(localItem.key, localItem);
        itemsToSync.push(localItem);
      } else if (!existing.videoUrl && localItem.videoUrl) {
        existing.videoUrl = localItem.videoUrl;
        itemsToSync.push(existing);
      }
    }

    state.allItems = Array.from(cloudByKey.values());
    els.fallbackBanner.classList.add('hidden');
    renderAll();

    if (firestoreReachable && itemsToSync.length > 0) {
      try {
        setCloudBadge(`Syncing ${itemsToSync.length} items...`, null);
        await seedPostsToFirebase(itemsToSync);
        await setDoc(STATE_DOC_REF, { seededComplete: true, updatedAt: Date.now() }, { merge: true });
        await persistGlobalMeta();
        setCloudBadge('Firebase Synced', 'synced');
      } catch {
        setCloudBadge('Local Only (Firestore rules)', 'error');
      }
    } else if (firestoreReachable) {
      await setDoc(STATE_DOC_REF, { seededComplete: true, updatedAt: Date.now() }, { merge: true }).catch(() => undefined);
      setCloudBadge('Firebase Synced', 'synced');
    }
  } catch {
    if (cloudByKey.size > 0) {
      state.allItems = Array.from(cloudByKey.values());
      setCloudBadge('Firebase Synced', 'synced');
    } else {
      els.fallbackBanner.classList.remove('hidden');
    }
    renderAll();
  }
}

void init();
