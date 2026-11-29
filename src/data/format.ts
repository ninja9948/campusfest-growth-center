const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Indian digit grouping: 600000 -> ₹6,00,000 */
export const formatINR = (value: number) => `₹${inr.format(Math.round(value))}`;

export const formatCount = (value: number) => count.format(value);

export const formatPercent = (fraction: number) => {
  const percent = Math.round(fraction * 1000) / 10;
  return `${percent}%`;
};
