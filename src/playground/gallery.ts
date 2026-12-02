import { icon } from '../interfaceIcons';
import type { DemoDefinition } from './types';

import { metadata, previews, groups, tagTones } from './catalogMetadata';
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export class Gallery {
  matches: DemoDefinition[];
  selected = '';
  engine = 'all';
  favorites = new Set<string>();
  onlyFavorites = false;
  tags = new Set<string>();
  video?: HTMLVideoElement;
  abort = new AbortController();
  constructor(readonly demos: DemoDefinition[], readonly onSelect: (id: string) => void, readonly onFilter: () => void) {
    this.matches = demos;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem('konnie-fx-favorites-v1') ?? '[]');
      if (Array.isArray(saved)) this.favorites = new Set(saved.filter(id => demos.some(demo => demo.id === id)));
    } catch { /* Favorites are optional. */ }
    document.querySelectorAll<HTMLButtonElement>('[data-engine]').forEach(button => {
      button.onclick = () => { this.engine = button.dataset.engine!; this.render(); this.onFilter(); };
    });
    el<HTMLInputElement>('search').oninput = () => { this.render(); this.onFilter(); };
    el('favorites-only').onclick = () => { this.onlyFavorites = !this.onlyFavorites; this.render(); this.onFilter(); };
    el('filter-toggle').onclick = () => {
      const panel = el('tag-filters'); panel.hidden = !panel.hidden;
      el('filter-toggle').setAttribute('aria-expanded', String(!panel.hidden));
    };
    for (const group of groups) {
      const field = document.createElement('fieldset');
      const legend = document.createElement('legend'); legend.textContent = { subject: 'Tags', behavior: 'Behavior', games: 'Games' }[group];
      field.append(legend);
      const values = [...new Set(demos.flatMap(demo => metadata[demo.id]?.[group] ?? []))];
      for (const value of values) {
        const button = document.createElement('button'); button.textContent = value;
        button.className = 'tag-chip'; button.dataset.tone = tagTones[value] ?? 'blue';
        button.dataset.tag = `${group}:${value}`; button.setAttribute('aria-pressed', 'false');
        button.onclick = () => { this.toggleTag(button.dataset.tag!); };
        field.append(button);
      }
      el('tag-filters').append(field);
    }
    document.addEventListener('visibilitychange', () => this.stopPreview(), { signal: this.abort.signal });

  }
  toggleTag(tag: string) {
    if (this.tags.has(tag)) this.tags.delete(tag); else this.tags.add(tag);
    this.render(); this.onFilter();
  }
  select(id: string) {
    this.selected = id;
    if (!el('effect-list').childElementCount) this.render();
    el('effect-list').querySelectorAll<HTMLButtonElement>('[data-effect]').forEach(button => {
      const active = button.dataset.effect === id;
      button.setAttribute('aria-current', String(active)); button.parentElement!.classList.toggle('selected', active);
    });
    const tags = el('effect-tags'); tags.replaceChildren();
    tags.setAttribute('role', 'group'); tags.setAttribute('aria-label', 'Filter by effect tags');
    const values = new Map<string, string>();
    for (const group of groups) for (const value of metadata[id]?.[group] ?? []) values.set(value, group + ':' + value);
    for (const [value, tag] of values) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'tag-chip'; button.textContent = value;
      button.dataset.tag = tag; button.dataset.tone = tagTones[value] ?? 'blue';
      button.title = 'Toggle ' + value + ' filter';
      button.setAttribute('aria-pressed', String(this.tags.has(tag)));
      button.onclick = () => this.toggleTag(tag);
      tags.append(button);
    }
  }
  render() {
    this.stopPreview();
    const query = el<HTMLInputElement>('search').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    this.matches = this.demos.filter(demo => {
      const data = metadata[demo.id];
      const text = `${demo.name} ${demo.subtitle} ${demo.description} ${data ? Object.values(data).flat().join(' ') : ''}`.toLowerCase();
      return (this.engine === 'all' || demo.engine === this.engine) && (!this.onlyFavorites || this.favorites.has(demo.id)) && query.every(word => text.includes(word)) && groups.every(group => {
        const values = [...this.tags].filter(tag => tag.startsWith(group + ':')).map(tag => tag.split(':')[1]);
        return !values.length || values.some(value => data?.[group].includes(value));
      });
    });
    document.querySelectorAll<HTMLButtonElement>('[data-engine]').forEach(button => {
      const active = button.dataset.engine === this.engine;
      button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll<HTMLButtonElement>('[data-tag]').forEach(button => button.setAttribute('aria-pressed', String(this.tags.has(button.dataset.tag!))));
    el('favorites-only').setAttribute('aria-pressed', String(this.onlyFavorites));
    el('filter-toggle').textContent = `Tags${this.tags.size ? ` (${this.tags.size})` : ''}`;
    el('result-count').textContent = `${this.matches.length} of ${this.demos.length} effects`;
    const chips = el('active-filters'); chips.replaceChildren();
    for (const tag of this.tags) {
      const chip = document.createElement('button'); chip.textContent = tag.split(':')[1] + ' ×';
      chip.className = 'tag-chip'; chip.dataset.tone = tagTones[tag.split(':')[1]] ?? 'blue';
      chip.setAttribute('aria-label', 'Remove ' + tag.replace(':', ' ') + ' filter');
      chip.onclick = () => this.toggleTag(tag); chips.append(chip);
    }
    if (this.tags.size || this.onlyFavorites || query.length || this.engine !== 'all') {
      const clear = document.createElement('button'); clear.textContent = 'Clear all';
      clear.onclick = () => { this.tags.clear(); this.onlyFavorites = false; this.engine = 'all'; el<HTMLInputElement>('search').value = ''; this.render(); this.onFilter(); };
      chips.append(clear);
    }
    const list = el('effect-list'); list.replaceChildren();
    for (const demo of this.matches) {
      const card = document.createElement('article'); card.className = 'gallery-card';
      card.classList.toggle('selected', demo.id === this.selected);
      const button = document.createElement('button'); button.className = 'effect-card'; button.dataset.effect = demo.id;
      button.setAttribute('aria-label', 'Show ' + demo.name); button.setAttribute('aria-current', String(demo.id === this.selected));
      const media = document.createElement('span'); media.className = 'card-preview';
      const image = document.createElement('img'); image.alt = ''; image.loading = 'lazy'; image.width = 320; image.height = 240;
      image.src = previews[`../../assets/previews/${demo.engine}/${demo.id}.webp`]; media.append(image);
      const title = document.createElement('strong'); title.textContent = demo.name;
      const badge = document.createElement('small'); badge.textContent = demo.engine === 'three' ? 'THREE · 3D' : 'PIXI · 2D';
      button.append(media, title, badge); button.onclick = () => this.onSelect(demo.id);
      const favorite = document.createElement('button'); favorite.className = 'favorite';
      favorite.innerHTML = icon('star');
      const updateFavorite = () => {
        const active = this.favorites.has(demo.id);
        favorite.setAttribute('aria-label', `${active ? 'Unfavorite' : 'Favorite'} ${demo.name}`); favorite.setAttribute('aria-pressed', String(active));
      };
      updateFavorite();
      favorite.onclick = () => {
        if (this.favorites.has(demo.id)) this.favorites.delete(demo.id); else this.favorites.add(demo.id);
        try { localStorage.setItem('konnie-fx-favorites-v1', JSON.stringify([...this.favorites])); } catch { /* Optional persistence. */ }
        if (this.onlyFavorites) { this.render(); this.onFilter(); el('favorites-only').focus(); } else updateFavorite();
      };
      const preview = () => {
        this.stopPreview();
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const url = previews[`../../assets/previews/${demo.engine}/${demo.id}.mp4`]; if (!url) return;
        const video = document.createElement('video'); video.src = url; video.muted = true; video.loop = true; video.playsInline = true;
        video.playbackRate = demo.id === 'clouds' ? 2.5 : 1;
        video.setAttribute('aria-hidden', 'true'); this.video = video; media.append(video);
        void video.play().catch(() => { video.remove(); });
      };
      button.onpointerenter = preview; button.onfocus = preview;
      button.onpointerleave = () => this.stopPreview(); button.onblur = () => this.stopPreview();
      card.append(button, favorite); list.append(card);
    }
    if (!this.matches.length) {
      const empty = document.createElement('p'); empty.className = 'empty';
      empty.textContent = this.onlyFavorites ? 'No favorites match. Star an effect or clear the filters.' : 'No effects match. Try fewer tags or clear the filters.'; list.append(empty);
    }
  }
  stopPreview() { if (this.video) { this.video.pause(); this.video.removeAttribute('src'); this.video.load(); this.video.remove(); this.video = undefined; } }
  destroy() { this.stopPreview(); this.abort.abort(); }
}
