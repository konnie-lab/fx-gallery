import brandMark from '../assets/brand/k.svg?raw';

const paths = {
  previous: 'M19 12H5m6-6-6 6 6 6',
  next: 'M5 12h14m-6-6 6 6-6 6',
  restart: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  pause: 'M8 5v14m8-14v14',
  resume: 'm7 4 12 8-12 8Z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  preview: 'M3 5h18v14H3z M10 9l5 3-5 3z',
  fullscreen: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  star: 'M12 3l3 6 6.5 1-4.75 4.6L18 21l-6-3.1L6 21l1.25-6.4L2.5 10 9 9Z',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 5 6 6',
  help: 'M9 8a3 3 0 1 1 4 2.8c-1 .4-1 1.3-1 2.7M12 17h.01',
} as const;

export function icon(name: keyof typeof paths) {
  return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name]}"/></svg>`;
}

export const brandLink = `<a class="brand" href="#/" aria-label="K Fx-Library home">
  <span class="brand-mark" aria-hidden="true">${brandMark}</span><span class="brand-title">Fx-Library</span></a>`;
