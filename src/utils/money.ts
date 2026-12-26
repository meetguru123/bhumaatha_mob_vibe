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
