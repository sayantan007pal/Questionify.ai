import { Search } from 'lucide-react';

/** The page header's search field (from 768px, as in the design). Filters the loaded rows. */
export function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="hidden h-10 w-60 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-fg-muted focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30 md:flex">
      <Search className="h-4 w-4" aria-hidden />
      <input
        type="search"
        aria-label="Search generations"
        placeholder="Search generations"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-sm text-fg placeholder:text-fg-muted/80 focus:outline-none"
      />
    </label>
  );
}
