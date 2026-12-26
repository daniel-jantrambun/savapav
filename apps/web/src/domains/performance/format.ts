export const RACE_LABELS: Record<number, string> = {
  5000: "5 km",
  10000: "10 km",
  21097.5: "Semi",
  42195: "Marathon",
};

export const percent = (value: number) =>
  `${(value * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`;
