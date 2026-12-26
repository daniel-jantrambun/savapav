type Props = {
  legend: string;
  options: { label: string; value: number }[];
  value: number;
  onChange: (value: number) => void;
};

/** Un choix parmi quatre, sur une ligne même sur téléphone (d'où des boutons sans marge, contrairement à `Chip`). */
export function Choices({ legend, options, value, onChange }: Props) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-2">{legend}</legend>
      <div className="grid grid-cols-4 gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`min-h-10 rounded-lg border text-sm ${
              value === option.value
                ? "border-accent bg-accent text-accent-ink"
                : "border-border bg-surface text-ink"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
