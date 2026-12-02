const files = import.meta.glob<string>(['../../assets/**/*.{png,jpg,jpeg,webp,gif,avif,svg,json,glb,gltf,fbx,obj,mtl,bin}', '!../../assets/gifs/**'], {
  eager: true,
  query: '?url',
  import: 'default',
});

type AssetInfo = { details: string; bytes: number };
const metadata = new Map<string, Promise<AssetInfo>>();

function geometryDetails(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return;
  const geometry = value as { metadata?: { type?: string }; data?: { attributes?: { position?: { itemSize?: number; array?: unknown[] } }; index?: { array?: unknown[] } } };
  if (geometry.metadata?.type !== 'BufferGeometry') return;
  const position = geometry.data?.attributes?.position;
  if (position?.itemSize !== 3 || !Array.isArray(position.array) || position.array.length % 3) return;
  const vertices = position.array.length / 3;
  const indices = geometry.data?.index?.array;
  const elements = Array.isArray(indices) ? indices.length : vertices;
  const triangles = elements % 3 === 0 ? ` · ${elements / 3} triangles` : '';
  return `Model · ${vertices} vertices${triangles}`;
}

function inspect(url: string, name: string): Promise<AssetInfo> {
  let pending = metadata.get(url);
  if (!pending) {
    pending = (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Could not read asset');
      const blob = await response.blob();
      const extension = name.split('.').pop()!.toLowerCase();
      if (extension === 'json') {
        let details = 'JSON';
        try { details = geometryDetails(JSON.parse(await blob.text())) ?? details; } catch { /* Keep file size and download available for unrecognized JSON. */ }
        return { details, bytes: blob.size };
      }
      if (!['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'svg'].includes(extension)) {
        const kind = ['glb', 'gltf', 'fbx', 'obj'].includes(extension) ? 'Model' : 'Model resource';
        return { details: `${kind} · ${extension.toUpperCase()}`, bytes: blob.size };
      }
      const objectUrl = URL.createObjectURL(blob);
      try {
        const image = new Image(); image.src = objectUrl;
        await image.decode();
        return { details: `Image · ${image.naturalWidth} × ${image.naturalHeight} px`, bytes: blob.size };
      } finally { URL.revokeObjectURL(objectUrl); }
    })();
    metadata.set(url, pending);
    pending.catch(() => metadata.delete(url));
  }
  return pending;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function renderAssets(effect: string, list: HTMLElement, count: HTMLElement): number {
  list.replaceChildren();
  const assets = Object.entries(files).filter(([path]) => path.split('/')[4] === effect).sort(([a], [b]) => a.localeCompare(b));
  count.textContent = String(assets.length);
  if (!assets.length) {
    const empty = document.createElement('li'); empty.textContent = 'No asset files for this effect.'; list.append(empty);
  }
  for (const [path, url] of assets) {
    const name = path.replace('../../assets/', '');
    const row = document.createElement('li');
    const link = document.createElement('a'); link.textContent = name; link.href = url; link.download = name.split('/').pop()!;
    link.title = `Download ${name}`;
    const info = document.createElement('span'); info.textContent = 'Reading asset details…';
    row.append(link, info); list.append(row);
    inspect(url, name).then(({ details, bytes }) => {
      info.textContent = `${details} · ${formatSize(bytes)}`;
    }).catch(() => { info.textContent = 'Asset details unavailable'; });
  }
  return assets.length;
}

export function assetFolders(effect: string): string[] {
  return [...new Set(Object.keys(files).filter(path => path.split('/')[4] === effect).map(path => path.split('/').slice(2, 5).join('/')))];
}
