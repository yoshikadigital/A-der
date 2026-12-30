import { useEffect } from 'react';
import { PAINT_FLAVOURS, type PaintFlavour } from '../data/paints';
import { PaintTube } from './PaintTube';
import { Icon } from './StudioIcons';

interface PigmentSafetyCardProps {
  flavour: PaintFlavour | null;
  onClose: () => void;
  onSelectAlternative: (id: number) => void;
}

export function PigmentSafetyCard({
  flavour,
  onClose,
  onSelectAlternative,
}: PigmentSafetyCardProps) {
  useEffect(() => {
    if (!flavour) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [flavour, onClose]);

  if (!flavour) return null;

  const alt = flavour.alternativeId !== undefined ? PAINT_FLAVOURS[flavour.alternativeId] : null;

  return (
    <div
      className="safety-card-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="safety-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="safety-card-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-14 w-7 shrink-0">
              <PaintTube flavour={flavour} />
            </div>
            <div className="min-w-0">
              <h3
                id="safety-card-title"
                className="font-editorial text-xl font-black leading-tight text-[#3a1e1e] truncate"
              >
                {flavour.name}
              </h3>
              <div className="mt-0.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#3a1e1e]/65">
                {flavour.pigmentCode} · {flavour.sizeLabel} · {flavour.lightfastness}
              </div>
              <div className="text-[11px] font-semibold text-[#3a1e1e]/60">
                {flavour.coat} · {flavour.opacity}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="safety-card-close"
            onClick={onClose}
            aria-label="Close pigments and safety card"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 border-t border-[#3a1e1e]/12 pt-3.5 text-xs leading-relaxed text-[#3a1e1e]/85">
          <div>
            <div className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#3a1e1e]/55">
              Formulation
            </div>
            <p className="mt-0.5">{flavour.ingredients}</p>
          </div>

          <div className="border-t border-[#3a1e1e]/10 pt-2.5">
            <p>
              <strong className="font-bold text-[#3a1e1e]">Contains:</strong> {flavour.contains}
            </p>
            <p className="mt-1 text-[#3a1e1e]/75">
              <strong className="font-bold text-[#3a1e1e]">Safety &amp; studio care:</strong>{' '}
              {flavour.mayContain}
            </p>
          </div>

          {flavour.soldOut && alt && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#d55575]/14 px-3 py-2.5">
              <span className="font-semibold text-[#3a1e1e]">
                Currently sold out · Try {alt.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  onSelectAlternative(alt.id);
                  onClose();
                }}
                className="shrink-0 rounded-full bg-[#3a1e1e] px-3 py-1 text-[11px] font-bold text-[#fff8f3]"
              >
                Switch
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
