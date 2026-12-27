/** ₹1,299 — rupees are whole on price tags; paise shown only when present (₹359.10). */
export const formatINR = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  const hasPaise = Math.round(amount * 100) % 100 !== 0;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  })}`;
};

export const discountPercent = (price: number | null, mrp: number | null): number =>
  price && mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

/**
 * Smaller image for a given display width. Unsplash URLs are resized server-side; other hosts are
 * returned unchanged. Keeps grids from decoding 900px photos into 150px tiles.
 */
export const sizedImage = (url: string | null | undefined, width: number): string | undefined => {
  if (!url) return undefined;
  if (url.includes('images.unsplash.com')) {
    const u = url.replace(/([?&])w=\d+/, `$1w=${width}`);
    return u.includes('w=') ? u : `${u}${u.includes('?') ? '&' : '?'}w=${width}`;
  }
  return url;
};

/** Translation options for a counted phrase: `n` fills the text, `count` picks singular/plural wording. */
export const nCount = (n: number) => ({ n, count: n });
