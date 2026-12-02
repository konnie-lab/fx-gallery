import './hub.css';
import { brandLink } from '../interfaceIcons';
import { setupThemePicker } from '../playground/themes';
import { components } from './catalog';
import { setupCatalog, type CatalogState } from './search';

export function setupLibraryHub(fxApp: HTMLElement, onRoute: (active: boolean) => void, onSelect: (id: string) => void) {
  const root = document.createElement('main');
  root.id = 'library-hub';
  fxApp.before(root);
  const state: CatalogState = { query: '', tags: new Set(), expanded: false, scroll: 0 };
  let disposeCatalog: (() => void) | undefined;

  function render(focus = false) {
    disposeCatalog?.();
    disposeCatalog = undefined;
    root.replaceChildren();

    const route = location.hash;
    const effectHref = !route || route === '#/' ? '#/fx/fire' : route;
    const effect = components.find(item => item.href === effectHref);
    fxApp.hidden = !effect;
    root.hidden = Boolean(effect);
    document.body.classList.toggle('hub-active', !effect);
    document.title = effect ? 'Effect playground | K Fx-Library' : 'K Fx-Library | Effects & Particles';
    if (effect) onSelect(effect.id);
    onRoute(Boolean(effect));

    if (effect) {
      if (focus) fxApp.querySelector<HTMLElement>('#effect-title')?.focus({ preventScroll: true });
      return;
    }
    root.innerHTML = `
      <header class="catalog-header">
        ${brandLink}
        <h1>Effects &amp; Particles</h1>
        <div id="hub-theme" class="theme-picker theme-toggle" role="group" aria-label="Interface theme"></div>
      </header>
      <section class="workspace-catalog" aria-label="Effect catalog"></section>`;
    setupThemePicker(root.querySelector<HTMLElement>('#hub-theme')!);
    disposeCatalog = setupCatalog(root.querySelector<HTMLElement>('.workspace-catalog')!, state);
    if (focus) root.querySelector<HTMLInputElement>('input[type="search"]')?.focus({ preventScroll: true });
  }

  const onHash = () => render(true);
  window.addEventListener('hashchange', onHash);
  render();
  return () => {
    disposeCatalog?.();
    window.removeEventListener('hashchange', onHash);
    root.remove();
    document.body.classList.remove('hub-active');
  };
}
