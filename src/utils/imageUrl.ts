const SAFE_ESPN_IMAGE_PATH = /^\/i\/[A-Za-z0-9/_\-.]+$/;

/**
 * Reescribe URLs de escudos/emblemas de ESPN (que llegan en 500x500px, ~36 KB)
 * hacia el redimensionador oficial de ESPN CDN (64x64px, ~5 KB, ~85% menos peso).
 * Para cualquier otro host retorna la URL sin cambios.
 */
export function optimizeEspnAssetUrl(url: string | null | undefined, targetPx = 64): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.hostname === 'a.espncdn.com' &&
      SAFE_ESPN_IMAGE_PATH.test(parsed.pathname)
    ) {
      const clamped = Math.max(32, Math.min(128, Math.round(targetPx)));
      return `https://a.espncdn.com/combiner/i?img=${parsed.pathname}&w=${clamped}&h=${clamped}&scale=crop&cquality=80`;
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}
