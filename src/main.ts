import { brandLink, icon } from './interfaceIcons';
import './style.css';
import './gallery.css';
import { setupLibraryHub } from './library/hub';
import { Gallery } from './playground/gallery';
import { setupThemePicker } from './playground/themes';
import { demos } from './playground/registry';
import { assetFolders, renderAssets } from './playground/assets';
import { ThreeStage } from './playground/scenes/ThreeStage';
import { PixiStage } from './playground/scenes/PixiStage';
import type { DemoInstance, Engine, Settings } from './playground/types';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <aside class="catalog">
    <div class="sidebar-brand-row">${brandLink}<div id="theme-picker" class="theme-picker theme-toggle" role="group" aria-label="Interface theme"></div></div>
    <div class="section-caption">LIBRARY <span>${String(demos.length).padStart(2, '0')}</span></div>
    <div class="engine-tabs" role="group" aria-label="Engine">
      <button data-engine="all">All</button><button data-engine="three">Three <span>${demos.filter(demo => demo.engine === 'three').length}</span></button><button data-engine="pixi">Pixi <span>${demos.filter(demo => demo.engine === 'pixi').length}</span></button>
    </div>
    <label class="search">${icon('search')}<input id="search" type="search" placeholder="Find an effect…" aria-label="Search effects" autocomplete="off"></label>
    <div class="catalog-tools"><button id="favorites-only" aria-pressed="false">${icon('star')} Favorites</button><button id="filter-toggle" aria-expanded="false" aria-controls="tag-filters">Tags</button></div>
    <div id="tag-filters" hidden></div><div id="active-filters"></div>
    <div class="gallery-heading"><div id="result-count" role="status"></div></div>
    <div class="gallery-scroll"><nav id="effect-list" aria-label="Effects"></nav></div>
    <div class="catalog-bottom"><span class="live-dot"></span> Local collection</div>
  </aside>
  <main>
    <header class="topbar"><div class="breadcrumb"><a class="libraries-back" href="#/catalog">&#8592; FX catalog</a> <span>/</span> <b id="engine-label">THREE.JS</b></div><div class="topbar-actions"><button id="toggle-settings" aria-expanded="true" aria-controls="inspector">Settings</button></div></header>
    <section class="workspace">
      <div class="scene-column">
        <div class="effect-heading"><div><div class="eyebrow" id="effect-kind">3D EFFECT</div><h1 id="effect-title" tabindex="-1">Loading…</h1><p id="effect-subtitle">Preparing the scene and textures</p></div><div class="navigation"><span id="counter"></span><button id="previous" class="icon-button" aria-label="Previous effect" title="Previous effect (←)">${icon('previous')}</button><button id="next" class="icon-button" aria-label="Next effect" title="Next effect (→)">${icon('next')}</button></div></div>
        <div class="stage-area"><div id="scene-frame"><div class="scene-overlay"><span id="scene-badge">THREE.JS</span><span id="fps">— FPS</span></div><button id="close-expanded" aria-label="Exit expanded view">× <span>Esc</span></button><div id="viewport"></div><div id="loading" role="status">Loading effects…</div></div>
        </div><div class="transport"><div class="transport-main"><button id="pause" class="primary" aria-label="Pause">${icon('pause')} <span>Pause</span></button><button id="restart" title="Restart the animation">${icon('restart')} Restart</button></div><span id="status" class="transport-status" role="status">Loading assets</span><div class="transport-secondary"><button popovertarget="help-panel" aria-label="Keyboard shortcuts" title="Keyboard shortcuts">${icon('help')}</button><button id="snapshot" title="Save the current scene as PNG">${icon('download')} PNG</button><button id="gif">${icon('preview')} GIF</button><button id="fullscreen" aria-label="Fullscreen" title="Expand the scene">${icon('fullscreen')}</button></div></div>
        <section class="about effect-info"><div class="effect-description"><p id="description"></p><div id="effect-tags"></div></div><div class="resource-actions"><button popovertarget="source-panel">Source</button><button popovertarget="assets-panel">Assets <span id="asset-count"></span></button></div></section>

      </div>
      <aside class="inspector" id="inspector">
        <div class="inspector-heading"><h2>Settings</h2><button id="reset" class="text-button" title="Restore default effect and scene settings">Reset</button></div>
        <div class="control-section playback-controls"><div class="section-caption">PLAYBACK</div><label class="range-control"><span>Speed <output id="speed-value">1×</output></span><input id="speed" type="range" min="0" max="4" step="0.1" value="1" aria-label="Speed"><small>Global time multiplier</small></label><label class="range-control"><span>Scene zoom <output id="zoom-value">1×</output></span><input id="zoom" type="range" min="0.6" max="1.6" step="0.05" value="1" aria-label="Scene zoom"></label></div>
        <div class="control-section effect-settings"><div class="section-caption">EFFECT SETTINGS</div><div id="effect-controls"></div><button id="copy-settings" title="Copy source path, speed and this effect's parameters as JSON">Copy settings</button><p class="copy-settings-hint">Source path, speed and effect parameters.</p></div>

        <div class="shortcut-note"><kbd>R</kbd> reset settings<br>Your selection and settings are saved automatically.</div>
      </aside>
    </section>
  </main>
  <div id="source-panel" class="resource-panel" popover><div class="dialog-heading"><h2>Source</h2><button popovertarget="source-panel" popovertargetaction="hide" aria-label="Close source">&#215;</button></div><code id="source-path"></code><button id="copy-path">Copy source path</button></div>
  <div id="assets-panel" class="resource-panel" popover><div class="dialog-heading"><h2>Assets</h2><button popovertarget="assets-panel" popovertargetaction="hide" aria-label="Close assets">&#215;</button></div><code id="assets-path"></code><button id="copy-assets">Copy assets folder</button><ul id="asset-list"></ul></div>
  <div id="help-panel" class="resource-panel" popover><div class="dialog-heading"><h2>Keyboard shortcuts</h2><button popovertarget="help-panel" popovertargetaction="hide" aria-label="Close shortcuts">&#215;</button></div><p><kbd>&larr;</kbd> <kbd>&rarr;</kbd> Previous / next effect</p><p><kbd>Space</kbd> Pause / resume</p><p><kbd>R</kbd> Reset settings</p><p><kbd>Esc</kbd> Close panel / exit expanded view</p></div>
  <dialog id="gif-dialog"><div class="dialog-heading"><h2 id="gif-title">GIF preview</h2><button id="close-gif" class="icon-button" aria-label="Close GIF">×</button></div><img id="gif-image" alt="Recorded effect preview"><p>Saved preview from assets/gifs. Current scene settings may differ.</p><a id="download-gif" download>Download GIF ↓</a></dialog>
  <dialog id="settings-dialog"><div class="dialog-heading"><h2>Copy settings</h2><button id="close-settings" class="icon-button" aria-label="Close settings export">×</button></div><p>Clipboard access is unavailable. Copy the selected JSON with Ctrl+C or ⌘C.</p><textarea id="settings-json" aria-label="Settings JSON" readonly spellcheck="false"></textarea></dialog>
`;

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
setupThemePicker(element('theme-picker'));
const viewport = element('viewport');
const status = element('status');
const speedInput = element<HTMLInputElement>('speed');
const zoomInput = element<HTMLInputElement>('zoom');
const storageKey = 'konnie-fx-playground-v1';
type SavedState = { selected?: string; speed?: number; zoom?: number; settings?: Record<string, Settings> };
let saved: SavedState = {};
try { saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {}; } catch { /* Storage is optional. */ }
let selected = demos.find(demo => demo.id === saved.selected) ?? demos[0];
let engine: Engine = selected.engine;
let speed = typeof saved.speed === 'number' && Number.isFinite(saved.speed) ? Math.max(0, Math.min(4, saved.speed)) : 1;
let zoom = typeof saved.zoom === 'number' && Number.isFinite(saved.zoom) ? Math.max(0.6, Math.min(1.6, saved.zoom)) : 1;
let paused = false;
let instance: DemoInstance | undefined;
let stages: { three: ThreeStage; pixi: PixiStage };
let ready = false;
let activeFx = false;
let loadingStages = false;
let animationId = 0;
let destroyed = false;
const settings: Record<string, Settings> = {};
for (const demo of demos) {
  settings[demo.id] = { ...demo.defaults };
  for (const control of demo.controls) {
    const value = saved.settings?.[demo.id]?.[control.key];
    if (control.type === 'toggle' && typeof value === 'boolean') settings[demo.id][control.key] = value;
    if (control.type === 'color' && typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffffff) settings[demo.id][control.key] = value;
    if (control.type === 'range' && typeof value === 'number' && Number.isFinite(value)) settings[demo.id][control.key] = Math.max(control.min!, Math.min(control.max!, value));
  }
}

function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify({ selected: selected.id, speed, zoom, settings })); } catch { /* Works without persistence too. */ }
}

const gallery = new Gallery(demos, id => select(id), updateNavigation);
function updateNavigation() {
  const group = gallery.matches;
  const index = group.indexOf(selected);
  element('counter').textContent = (index < 0 ? '\u2014' : String(index + 1).padStart(2, '0')) + ' / ' + String(group.length).padStart(2, '0');
  for (const id of ['previous', 'next']) element<HTMLButtonElement>(id).disabled = !group.length || (group.length === 1 && index === 0);
}

function renderControls() {
  const controls = element('effect-controls'); controls.replaceChildren();
  for (const control of selected.controls) {
    const label = document.createElement('label'); label.className = control.type === 'toggle' ? 'toggle-control' : 'range-control';
    const title = document.createElement('span'); title.textContent = control.label;
    const input = document.createElement('input'); input.setAttribute('aria-label', control.label);
    input.type = control.type === 'toggle' ? 'checkbox' : control.type;
    const output = document.createElement('output');
    if (control.type === 'toggle') input.checked = Boolean(settings[selected.id][control.key]);
    else if (control.type === 'color') {
      input.value = '#' + Number(settings[selected.id][control.key]).toString(16).padStart(6, '0');
      output.textContent = input.value; title.append(output);
    }
    else {
      input.min = String(control.min); input.max = String(control.max); input.step = String(control.step);
      input.value = String(settings[selected.id][control.key]); output.textContent = input.value; title.append(output);
    }
    input.oninput = () => {
      settings[selected.id][control.key] = control.type === 'toggle' ? input.checked : control.type === 'color' ? parseInt(input.value.slice(1), 16) : Number(input.value);
      output.textContent = input.value; instance?.configure(settings[selected.id]); persist();
    };
    label.append(title, input);
    if (control.hint) { const hint = document.createElement('small'); hint.textContent = control.hint; label.append(hint); }
    controls.append(label);
  }
  speedInput.value = String(speed); element('speed-value').textContent = `${speed}×`;
  zoomInput.value = String(zoom); element('zoom-value').textContent = `${zoom}×`;
}

function resize() {
  if (!ready || !activeFx) return;
  const { width, height } = viewport.getBoundingClientRect();
  stages[engine].resize(Math.max(1, Math.round(width)), Math.max(1, Math.round(height)), zoom);
  instance?.resize?.();
  stages[engine].render();
}

function select(id: string) {
  const next = demos.find(demo => demo.id === id); if (!next) return;
  instance?.destroy(); instance = undefined;
  selected = next; engine = next.engine;
  if (ready) {
    instance = selected.create(stages, settings[selected.id]);
    viewport.replaceChildren(stages[engine].canvas); resize();
  }
  element('effect-title').textContent = selected.name;
  element('effect-subtitle').textContent = selected.subtitle;
  element('effect-kind').textContent = engine === 'three' ? '3D EFFECT' : '2D EFFECT';
  element('engine-label').textContent = engine === 'three' ? 'THREE.JS' : 'PIXI.JS';
  element('scene-badge').textContent = `${engine === 'three' ? 'THREE.JS' : 'PIXI.JS'} / LIVE`;
  element('description').textContent = selected.description;
  element('source-path').textContent = selected.path;
  element('assets-path').textContent = assetFolders(selected.id).join(' | ');
  const assetCount = renderAssets(selected.id, element('asset-list'), element('asset-count'));
  element('copy-assets').hidden = assetCount === 0;
  element('assets-path').hidden = assetCount === 0;
  status.textContent = ready ? (paused ? 'Animation paused' : 'Ready · textures loaded') : 'Loading assets';
  gallery.select(selected.id); updateNavigation(); renderControls(); persist();
}

function navigate(direction: number) {
  const group = gallery.matches;
  if (!group.length) return;
  const index = group.indexOf(selected);
  select(group[index < 0 ? (direction > 0 ? 0 : group.length - 1) : (index + direction + group.length) % group.length].id);
}
function pause() {
  paused = !paused;
  element('pause').innerHTML = paused ? `${icon('resume')} <span>Resume</span>` : `${icon('pause')} <span>Pause</span>`;
  element('pause').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  element('pause').setAttribute('aria-pressed', String(paused));
  status.textContent = paused ? 'Animation paused' : 'Animation resumed';
}
function reset() {
  settings[selected.id] = { ...selected.defaults }; speed = 1; zoom = 1;
  if (paused) pause(); select(selected.id); status.textContent = 'Settings reset';
}
element('toggle-settings').onclick = () => {
  const hidden = !element('inspector').hidden;
  element('inspector').hidden = hidden;
  document.querySelector('.workspace')!.classList.toggle('settings-hidden', hidden);
  element('toggle-settings').setAttribute('aria-expanded', String(!hidden));
};
element('previous').onclick = () => navigate(-1);
element('next').onclick = () => navigate(1);
element('pause').onclick = pause;
element('restart').onclick = () => { select(selected.id); status.textContent = 'Effect restarted'; };
element('reset').onclick = reset;
speedInput.oninput = () => { speed = Number(speedInput.value); element('speed-value').textContent = `${speed}×`; persist(); };
zoomInput.oninput = () => { zoom = Number(zoomInput.value); element('zoom-value').textContent = `${zoom}×`; resize(); persist(); };
element('copy-path').onclick = async () => {
  try { await navigator.clipboard.writeText(selected.path); status.textContent = 'Source path copied'; }
  catch { status.textContent = selected.path; }
};
element('copy-assets').onclick = async () => {
  const path = assetFolders(selected.id).join("\n");
  try { await navigator.clipboard.writeText(path); status.textContent = 'Assets folder path copied'; }
  catch { status.textContent = `Copy this assets folder path: ${path}`; }
};
const settingsDialog = element<HTMLDialogElement>('settings-dialog');
element('close-settings').onclick = () => settingsDialog.close();
element('copy-settings').onclick = async () => {
  const text = JSON.stringify({ engine: selected.engine, effect: selected.id, path: selected.path, speed, settings: settings[selected.id] }, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = 'Settings and source path copied to clipboard';
  } catch {
    const field = element<HTMLTextAreaElement>('settings-json');
    field.value = text; settingsDialog.showModal(); field.focus(); field.select();
    status.textContent = 'Settings and source path ready to copy';
  }
};
element('snapshot').onclick = () => {
  if (!ready) return;
  stages[engine].render();
  const link = document.createElement('a'); link.href = stages[engine].canvas.toDataURL('image/png'); link.download = `${selected.id}.png`; link.click();
  status.textContent = 'Scene snapshot saved';
};
const dialog = element<HTMLDialogElement>('gif-dialog');
element('gif').onclick = () => {
  element<HTMLImageElement>('gif-image').src = selected.gif;
  element('gif-title').textContent = `${selected.name} · GIF`;
  const link = element<HTMLAnchorElement>('download-gif'); link.href = selected.gif; link.download = `${selected.id}.gif`;
  dialog.showModal();
};
element('close-gif').onclick = () => dialog.close();
dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
async function closeExpanded() {
  if (document.fullscreenElement) await document.exitFullscreen();
  element('scene-frame').classList.remove('expanded');
}
element('close-expanded').onclick = () => { void closeExpanded(); };
element('fullscreen').onclick = async () => {
  const scene = element('scene-frame');
  if (document.fullscreenElement || scene.classList.contains('expanded')) { await closeExpanded(); return; }
  try { await scene.requestFullscreen(); }
  catch { scene.classList.add('expanded'); }
};
document.addEventListener('keydown', event => {
  if (!activeFx) return;
  if (event.key === 'Escape' && element('scene-frame').classList.contains('expanded')) { void closeExpanded(); return; }
  if (document.querySelector(':popover-open') || dialog.open || settingsDialog.open || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]'))) return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); navigate(-1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); navigate(1); }
  if (event.code === 'Space' && !(event.target instanceof HTMLElement && event.target.closest('button, a'))) { event.preventDefault(); pause(); }
  if (event.code === 'KeyR') reset();
});
const observer = new ResizeObserver(resize); observer.observe(viewport);
let lastTime = 0; let fpsTime = 0; let frames = 0;
function frame(time: number) {
  if (destroyed || !activeFx) { animationId = 0; return; }
  const delta = lastTime ? Math.min(100, time - lastTime) : 0; lastTime = time;
  if (!document.hidden && ready && !dialog.open) {
    if (!paused && speed > 0) instance?.update(delta * speed);
    stages[engine].render(); frames++;
    if (time - fpsTime > 1000) { element('fps').textContent = `${Math.round(frames * 1000 / (time - fpsTime))} FPS`; frames = 0; fpsTime = time; }
  }
  animationId = requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { lastTime = 0; fpsTime = performance.now(); frames = 0; });

select(selected.id);
function openFx(active: boolean) {
  activeFx = active;
  if (!active) {
    gallery.stopPreview();
    cancelAnimationFrame(animationId); animationId = 0;
    document.querySelectorAll<HTMLElement>('#app [popover]:popover-open').forEach(panel => panel.hidePopover());
    dialog.close(); settingsDialog.close(); void closeExpanded();
    return;
  }
  lastTime = 0; fpsTime = performance.now(); frames = 0;
  if (ready) {
    resize();
    if (!animationId) animationId = requestAnimationFrame(frame);
    return;
  }
  if (loadingStages) return;
  loadingStages = true;
  Promise.all([ThreeStage.create(), PixiStage.create()]).then(([three, pixi]) => {
    if (destroyed) { three.destroy(); pixi.destroy(); return; }
    stages = { three, pixi }; ready = true;
    element('loading').hidden = true; select(selected.id);
    if (activeFx) { fpsTime = performance.now(); animationId = requestAnimationFrame(frame); }
  }).catch(error => {
    loadingStages = false;
    element('loading').textContent = `Could not load the scene: ${String(error)}`;
    status.textContent = 'Refresh the page to try again'; console.error(error);
  });
}
const destroyHub = setupLibraryHub(app, openFx, id => {
  gallery.tags.clear(); gallery.onlyFavorites = false; gallery.engine = 'all';
  element<HTMLInputElement>('search').value = ''; gallery.render(); select(id);
});

function destroy() {
  destroyHub();
  gallery.destroy(); destroyed = true; cancelAnimationFrame(animationId); observer.disconnect(); instance?.destroy();
  if (ready) { stages.three.destroy(); stages.pixi.destroy(); }
}
if (import.meta.hot) import.meta.hot.dispose(destroy);
