'use client';

import { useState } from 'react';
import { Download, X } from 'lucide-react';
import type { OutputFormat } from '@/types';
import { Button, IconButton } from '../components/Button';

export const FORMAT_LABELS: Record<OutputFormat, string> = {
  pdf: 'PDF',
  docx: 'Word',
  json: 'JSON',
  csv: 'CSV',
  txt: 'Text',
};

export interface ExportProps {
  formats: OutputFormat[];
  onExport: (format: OutputFormat) => void;
  /** Format currently being prepared. */
  busy?: OutputFormat;
}

/** Desktop: one button per format, the first one primary. */
export function ExportButtons({ formats, onExport, busy }: ExportProps) {
  return (
    <div className="hidden flex-wrap gap-2 sm:flex">
      {formats.map((f, i) => (
        <Button key={f} variant={i === 0 ? 'primary' : 'secondary'} loading={busy === f} leftIcon={<Download className="h-4 w-4" />} onClick={() => onExport(f)}>
          {FORMAT_LABELS[f]}
        </Button>
      ))}
    </div>
  );
}

/**
 * Phone: a bar fixed to the bottom with a secondary action and Export,
 * which opens a sheet of formats. Hidden from 640px up.
 */
export function ExportBar({ formats, onExport, busy, secondary }: ExportProps & { secondary?: { label: string; onClick: () => void } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:hidden">
        {secondary && (
          <Button variant="secondary" size="lg" className="flex-1" onClick={secondary.onClick}>
            {secondary.label}
          </Button>
        )}
        <Button size="lg" className="flex-[2]" leftIcon={<Download className="h-[18px] w-[18px]" />} onClick={() => setOpen(true)} loading={!!busy}>
          Export
        </Button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 sm:hidden" role="dialog" aria-modal="true" aria-labelledby="export-title">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 rounded-t-2xl bg-surface px-4 pb-6 pt-3 shadow-overlay">
            <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-line" aria-hidden />
            <div className="flex items-center justify-between">
              <h2 id="export-title" className="font-heading text-lg font-semibold text-fg">
                Export questions
              </h2>
              <IconButton label="Close" size="lg" icon={<X className="h-5 w-5" />} onClick={() => setOpen(false)} />
            </div>
            {formats.map((f) => (
              <Button
                key={f}
                variant="secondary"
                size="lg"
                fullWidth
                className="justify-start"
                leftIcon={<Download className="h-[18px] w-[18px]" />}
                onClick={() => {
                  onExport(f);
                  setOpen(false);
                }}
              >
                {FORMAT_LABELS[f]}
              </Button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
