// DESIGN §5 Spec table: datasheet rows instead of cards or bullets. Mono label in a fixed left column, value
// beside it, a dotted rule per row. Use non-breaking spaces in values to keep numbers with their units.
export type SpecRow = { label: string; value: string };

export function SpecTable({ rows, className = "" }: { rows: SpecRow[]; className?: string }) {
  return (
    <dl className={className}>
      {rows.map((r) => (
        <div key={r.label} className="rule-dotted grid grid-cols-[8.5rem_1fr] gap-4 py-3 max-md:grid-cols-[6.5rem_1fr]">
          <dt className="type-label pt-[0.2em] text-grey-brown">{r.label}</dt>
          <dd className="type-body2 text-cream">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
