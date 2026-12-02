import { tagTones } from '../playground/catalogMetadata';
import { components, filterGroups, filterLabels } from './catalog';

export type CatalogState = { query: string; tags: Set<string>; expanded: boolean; scroll: number };
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export function setupCatalog(root: HTMLElement, state: CatalogState) {
  let video: HTMLVideoElement | undefined;
  let previewCanvas: HTMLCanvasElement | undefined;
  let videoFrame = 0;
  const stopPreview = () => {
    if (video) { video.cancelVideoFrameCallback(videoFrame); video.pause(); video.removeAttribute('src'); video.load(); video.remove(); video = undefined; }
    previewCanvas?.remove(); previewCanvas = undefined;
  };
  const groups = filterGroups;
  const tags = groups.flatMap(group =>
    [...new Set(components.flatMap(item => item.tags[group]))]
      .map(value => ({ group, value, key: [group, value].join(':') })));
  const acceptsTag = (item: typeof components[number], tag: typeof tags[number]) => item.tags[tag.group].includes(tag.value);
  root.innerHTML = `
    <div class="global-toolbar">
      <label class="global-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" aria-label="Search effects" placeholder="Search names, tags or games..." autocomplete="off"><button type="button" class="clear-query" aria-label="Clear search" hidden>&#215;</button></label>
      <button type="button" class="global-tag-toggle" aria-expanded="false" aria-controls="global-tag-panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-7 0v6"/></svg><span>Tags</span></button>
    </div>
    <div class="global-filter-panel" id="global-tag-panel" hidden></div>
    <div class="catalog-results-bar"><div><span class="catalog-result-count" role="status" aria-live="polite"></span><span class="catalog-preview-hint">Hover to preview</span></div></div>
    <div class="catalog-active-filters" aria-label="Active filters"></div>
    <div class="component-results" aria-label="Matching effects"></div>`;
  const input = root.querySelector<HTMLInputElement>('input')!;
  const panel = root.querySelector<HTMLElement>('.global-filter-panel')!;
  const toggle = root.querySelector<HTMLButtonElement>('.global-tag-toggle')!;
  const clear = root.querySelector<HTMLButtonElement>('.clear-query')!;
  const results = root.querySelector<HTMLElement>('.component-results')!;
  input.value = state.query;
  panel.hidden = !state.expanded; toggle.setAttribute('aria-expanded', String(state.expanded));
  toggle.onclick = () => { state.expanded = !state.expanded; panel.hidden = !state.expanded; toggle.setAttribute('aria-expanded', String(state.expanded)); };
  input.oninput = () => { state.query = input.value; renderResults(); };
  input.onkeydown = event => { if (event.key === 'Escape') { state.query = ''; input.value = ''; renderResults(); } };
  clear.onclick = () => { state.query = ''; input.value = ''; renderResults(); input.focus(); };
  const toggleTag = (key: string) => { if (state.tags.has(key)) state.tags.delete(key); else state.tags.add(key); renderResults(); };
  const reset = () => { state.query = ''; state.tags.clear(); input.value = ''; renderResults(); input.focus(); };

  function renderFilters() {
    const focusedKey = panel.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.filterKey : undefined;
    panel.replaceChildren();
    for (const group of groups) {
      const options = tags.filter(tag => tag.group === group);
      if (!options.length) continue;
      const field = document.createElement('fieldset'); const legend = document.createElement('legend');
      legend.textContent = filterLabels[group]; field.append(legend);
      for (const tag of options) {
        const button = document.createElement('button'); button.className = 'tag-chip'; button.textContent = tag.value; button.dataset.tone = tagTones[tag.value] ?? 'blue'; button.dataset.filterKey = tag.key;
        button.setAttribute('aria-pressed', String(state.tags.has(tag.key))); button.onclick = () => toggleTag(tag.key); field.append(button);
      }
      panel.append(field);
    }
    if (focusedKey) [...panel.querySelectorAll<HTMLButtonElement>('[data-filter-key]')].find(button => button.dataset.filterKey === focusedKey)?.focus({ preventScroll: true });
  }

  function renderResults() {
    stopPreview();
    const words = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = components.filter(item => {
      const text = [item.name, item.description, item.format, item.keywords, ...Object.values(item.tags).flat()].join(' ').toLowerCase();
      return words.every(word => text.includes(word)) && groups.every(group => {
        const chosen = tags.filter(tag => tag.group === group && state.tags.has(tag.key));
        return !chosen.length || chosen.some(tag => acceptsTag(item, tag));
      });
    });
    clear.hidden = !state.query;
    const filterCount = state.tags.size;
    toggle.querySelector('span')!.textContent = `Tags${filterCount ? ` (${filterCount})` : ''}`;
    renderFilters();
    root.querySelector('.catalog-result-count')!.textContent = `${matches.length} of ${components.length} effects`;
    const active = root.querySelector<HTMLElement>('.catalog-active-filters')!; active.replaceChildren();
    for (const tag of tags.filter(tag => state.tags.has(tag.key))) {
      const button = document.createElement('button'); button.className = 'tag-chip'; button.dataset.tone = tagTones[tag.value] ?? 'blue';
      button.textContent = tag.value + ' \u00d7'; button.setAttribute('aria-label', `Remove ${tag.value} filter`); button.onclick = () => toggleTag(tag.key); active.append(button);
    }
    if (state.tags.size || state.query) { const button = document.createElement('button'); button.textContent = 'Clear all'; button.onclick = reset; active.append(button); }
    results.replaceChildren();
    for (const item of matches) {
      const card = document.createElement('article'); card.className = 'component-card';
      const link = document.createElement('a'); link.href = item.href; link.setAttribute('aria-label', 'Open ' + item.name); link.title = item.description;
      const itemTags = groups.flatMap(group => item.tags[group].map(value => tags.find(tag => tag.group === group && tag.value === value && acceptsTag(item, tag))!));
      const orderedTags = itemTags.map(tag => ({
        value: tag.value, tone: tagTones[tag.value] ?? 'blue',
        selected: state.tags.has(tag.key), select: () => toggleTag(tag.key),
      }));
      const visibleCount = 2;
      link.innerHTML = `<div class="component-art"><img src="${escape(item.poster)}" alt="" loading="lazy" width="320" height="240"><span class="component-format">${escape(item.format)}</span><span class="component-open" aria-hidden="true">&#8599;</span></div><div class="component-copy"><h2>${escape(item.name)}</h2></div>`;
      const chips = document.createElement('div'); chips.className = 'component-tags';
      for (const [index, tag] of orderedTags.entries()) {
        const button = document.createElement('button'); button.className = 'tag-chip'; button.dataset.tone = tag.tone; button.textContent = tag.value;
        button.hidden = index >= visibleCount;
        button.setAttribute('aria-label', `Filter by ${tag.value}`); button.setAttribute('aria-pressed', String(tag.selected)); button.onclick = tag.select; chips.append(button);
      }
      if (orderedTags.length > visibleCount) {
        const more = document.createElement('button'); more.className = 'component-more-tags'; more.textContent = '+' + (orderedTags.length - visibleCount);
        more.setAttribute('aria-label', 'Show all tags for ' + item.name); more.setAttribute('aria-expanded', 'false');
        more.onclick = () => {
          const expanded = more.getAttribute('aria-expanded') !== 'true';
          chips.querySelectorAll<HTMLButtonElement>('.tag-chip').forEach((chip, index) => { chip.hidden = !expanded && index >= visibleCount; });
          more.setAttribute('aria-expanded', String(expanded)); more.textContent = expanded ? 'Less' : '+' + (orderedTags.length - visibleCount);
          more.setAttribute('aria-label', (expanded ? 'Show fewer tags for ' : 'Show all tags for ') + item.name);
        };
        chips.append(more);
      }
      const preview = () => {
        stopPreview(); if (!item.video || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const playing = document.createElement('video'); playing.src = item.video; playing.muted = true; playing.loop = true; playing.playsInline = true; playing.setAttribute('aria-hidden', 'true');
        playing.playbackRate = item.id === 'clouds' ? 2.5 : 1;
        // Paint into an opaque canvas instead of a native video overlay.
        // This keeps fractional card edges in the page's normal composition.
        const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
        const context = canvas.getContext('2d', { alpha: false })!;
        playing.hidden = true; link.querySelector('.component-art')!.append(playing);
        video = playing;
        void playing.play().then(() => {
          if (video !== playing) return;
          canvas.width = playing.videoWidth; canvas.height = playing.videoHeight;
          previewCanvas = canvas;
          const draw = () => {
            if (video !== playing) return;
            context.drawImage(playing, 0, 0, canvas.width, canvas.height);
            videoFrame = playing.requestVideoFrameCallback(draw);
          };
          draw(); link.querySelector('.component-art')!.append(canvas);
        }).catch(() => { if (video === playing) stopPreview(); });
      };
      link.onpointerenter = preview; link.onpointerleave = stopPreview; link.onfocus = preview; link.onblur = stopPreview;
      card.append(link, chips); results.append(card);
    }
    if (!matches.length) {
      const empty = document.createElement('div'); empty.className = 'catalog-empty';
      const heading = document.createElement('h2'); heading.textContent = 'No matching effects';
      const note = document.createElement('p'); note.textContent = 'Try another name, game or fewer tags.';
      const button = document.createElement('button'); button.textContent = 'Clear filters'; button.onclick = reset; empty.append(heading, note, button); results.append(empty);
    }
  }
  results.onscroll = stopPreview;
  const onVisibility = () => { if (document.hidden) stopPreview(); };
  document.addEventListener('visibilitychange', onVisibility);
  renderResults(); results.scrollTop = state.scroll;
  return () => { state.scroll = results.scrollTop; stopPreview(); document.removeEventListener('visibilitychange', onVisibility); };
}
