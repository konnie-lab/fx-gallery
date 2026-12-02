const themes = [
  { id: 'ink', name: 'Dark' },
  { id: 'cream', name: 'Light' },
];

export function setupThemePicker(container: HTMLElement) {
  const storageKey = 'konnie-fx-theme-v1';
  let selected = document.documentElement.dataset.theme ?? 'ink';
  try {
    const saved = localStorage.getItem(storageKey);
    if (themes.some(theme => theme.id === saved)) selected = saved!;
  } catch { /* Appearance also works without browser storage. */ }

  themes.forEach(theme => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.themeOption = theme.id;
    button.title = `Switch to ${theme.name.toLowerCase()} theme`;
    button.setAttribute('aria-label', button.title);
    button.innerHTML = theme.id === 'ink'
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14a8.5 8.5 0 0 1-10.5-10.5A8.5 8.5 0 1 0 20.5 14Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';
    button.onclick = () => {
      selected = theme.id;
      apply();
      if (container.classList.contains('theme-toggle')) container.querySelector<HTMLButtonElement>('button:not([hidden])')!.focus({ preventScroll: true });
      try { localStorage.setItem(storageKey, selected); } catch { /* Storage is optional. */ }
    };
    container.append(button);
  });

  function apply() {
    document.documentElement.dataset.theme = selected;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
    document.querySelectorAll<HTMLElement>('[data-theme-option]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeOption === selected));
      if (button.parentElement?.classList.contains('theme-toggle')) button.hidden = button.dataset.themeOption === selected;
    });
  }

  apply();
}
