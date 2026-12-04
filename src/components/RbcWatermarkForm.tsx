'use client';

import { useEffect, useRef, useState } from 'react';

import { canvasToPngBlob, rbcCityLabel, rbcFilename, renderRbcWatermark } from '@/lib/drawRbcWatermark';
import { RBC_SESSION_LABELS } from '@/lib/rbcLayout';

import type { RbcDay, RbcOrientation, RbcSession } from '@/lib/rbcLayout';

const DAYS: RbcDay[] = [1, 2, 3];
const SESSIONS: RbcSession[] = ['morning', 'evening'];
const ORIENTATIONS: RbcOrientation[] = ['landscape', 'portrait'];
const PREVIEW_DEBOUNCE_MS = 250;

interface Preview {
  url: string;
  blob: Blob;
}

type Previews = Partial<Record<RbcOrientation, Preview>>;

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Segmented<T extends string | number>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="space-y-2">
      <span className="block text-[12px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">{label}</span>
      <div className="flex bg-[var(--surface-subtle)] rounded-full p-1 border border-[var(--border)]">
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={selected}
              className={`flex-1 py-2.5 text-[14px] font-medium rounded-full transition-colors duration-200 active:scale-[0.97] select-none ${
                selected
                  ? 'bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text)]'
                  : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

const primaryButtonClass =
  'w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-red)] hover:bg-[var(--brand-red-dark)] disabled:opacity-60 disabled:cursor-wait text-white text-[15px] font-semibold shadow-sm transition-colors active:scale-[0.98]';

const inputClass =
  'w-full h-11 px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[15px] text-[var(--text)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--brand-red)] transition-colors';

export function RbcWatermarkForm() {
  const [centre, setCentre] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [perDay, setPerDay] = useState<boolean>(false);
  const [dayAddresses, setDayAddresses] = useState<[string, string, string]>(['', '', '']);
  const [day, setDay] = useState<RbcDay>(1);
  const [session, setSession] = useState<RbcSession>('morning');
  const [previews, setPreviews] = useState<Previews>({});
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const previewsRef = useRef<Previews>({});
  const centreInputRef = useRef<HTMLInputElement>(null);
  const [needsName, setNeedsName] = useState<boolean>(false);

  function requireName(): boolean {
    if (centre.trim()) return true;
    setNeedsName(true);
    centreInputRef.current?.focus();
    return false;
  }

  function addressFor(d: RbcDay): string {
    return perDay ? dayAddresses[d - 1] : address;
  }

  const currentAddress = addressFor(day);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsRendering(true);
      try {
        const next: Previews = {};
        for (const orientation of ORIENTATIONS) {
          const canvas = await renderRbcWatermark({
            orientation,
            session,
            day,
            centre: centre.trim() || 'Your city',
            address: currentAddress,
          });
          const blob = await canvasToPngBlob(canvas);
          next[orientation] = { blob, url: URL.createObjectURL(blob) };
        }
        if (cancelled) {
          Object.values(next).forEach((p) => p && URL.revokeObjectURL(p.url));
          return;
        }
        Object.values(previewsRef.current).forEach((p) => p && URL.revokeObjectURL(p.url));
        previewsRef.current = next;
        setPreviews(next);
        setError(null);
      } catch (err) {
        if (!cancelled) setError('Could not draw the watermark. Please refresh the page and try again.');
        console.error(err);
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    }, PREVIEW_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [centre, currentAddress, day, session]);

  useEffect(() => {
    return () => {
      Object.values(previewsRef.current).forEach((p) => p && URL.revokeObjectURL(p.url));
    };
  }, []);

  async function handleDownloadOne(orientation: RbcOrientation) {
    const preview = previews[orientation];
    if (!requireName() || !preview) return;
    const { saveAs } = await import('file-saver');
    saveAs(preview.blob, rbcFilename(centre, day, session, orientation));
  }

  async function handleDownloadAll() {
    if (!requireName()) return;
    setIsZipping(true);
    setError(null);
    try {
      const [{ default: JSZip }, { saveAs }] = await Promise.all([import('jszip'), import('file-saver')]);
      const zip = new JSZip();
      const folderName = centre.trim().replace(/[\\/:*?"<>|]+/g, '') || 'Centre';
      const root = zip.folder(folderName);
      if (!root) throw new Error('zip folder');
      for (const d of DAYS) {
        for (const s of SESSIONS) {
          const folder = root.folder(`DAY ${d}`)?.folder(`${RBC_SESSION_LABELS[s]} Session`);
          if (!folder) throw new Error('zip folder');
          for (const o of ORIENTATIONS) {
            const canvas = await renderRbcWatermark({ orientation: o, session: s, day: d, centre, address: addressFor(d) });
            folder.file(rbcFilename(centre, d, s, o), await canvasToPngBlob(canvas));
          }
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      saveAs(blob, `${folderName} - RBC 26 Watermarks.zip`);
    } catch (err) {
      setError('Could not build the ZIP file. Please try again.');
      console.error(err);
    } finally {
      setIsZipping(false);
    }
  }

  function updateDayAddress(index: number, value: string) {
    setDayAddresses((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
  }

  function handleTogglePerDay() {
    if (!perDay) setDayAddresses([address, address, address]);
    else setAddress(dayAddresses[day - 1]);
    setPerDay(!perDay);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr] items-start">
      <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 space-y-6">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text)] tracking-tight">RBC 26 Streaming Centre Watermark</h2>
          <p className="mt-1 text-[14px] text-[var(--text-muted)]">
            Enter your centre and address, pick the day and session, then download.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="rbc-centre" className="block text-[12px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            City / centre name
          </label>
          <input
            id="rbc-centre"
            className={`${inputClass} ${needsName ? 'border-[var(--brand-red)]' : ''}`}
            placeholder="e.g. Berlin"
            value={centre}
            ref={centreInputRef}
            onChange={(e) => {
              setCentre(e.target.value);
              if (e.target.value.trim()) setNeedsName(false);
            }}
            autoComplete="off"
          />
          {needsName && (
            <p className="text-[13px] font-semibold text-[var(--brand-red)]">Enter your centre name to download.</p>
          )}
          <p className="text-[13px] text-[var(--text-faint)]">
            Shows as <span className="font-semibold text-[var(--text-muted)]">{rbcCityLabel(centre || 'Your city')}</span>
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="rbc-address" className="block text-[12px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Address
            </label>
            <label className="flex items-center gap-2 text-[13px] text-[var(--text-muted)] cursor-pointer select-none">
              <input type="checkbox" checked={perDay} onChange={handleTogglePerDay} className="accent-[var(--brand-red)]" />
              Different address per day
            </label>
          </div>
          {perDay ? (
            <div className="space-y-2">
              {DAYS.map((d) => (
                <input
                  key={d}
                  aria-label={`Address for day ${d}`}
                  className={inputClass}
                  placeholder={`Day ${d} address`}
                  value={dayAddresses[d - 1]}
                  onChange={(e) => updateDayAddress(d - 1, e.target.value)}
                  autoComplete="off"
                />
              ))}
            </div>
          ) : (
            <input
              id="rbc-address"
              className={inputClass}
              placeholder="e.g. 1-2 Restoration House, NE29 7TN"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              autoComplete="off"
            />
          )}
          <p className="text-[13px] text-[var(--text-faint)]">Keep it short: building or street, then postcode.</p>
        </div>

        <Segmented<RbcDay>
          label="Day"
          value={day}
          onChange={setDay}
          options={DAYS.map((d) => ({ value: d, label: `Day ${d}` }))}
        />

        <Segmented<RbcSession>
          label="Session"
          value={session}
          onChange={setSession}
          options={SESSIONS.map((s) => ({ value: s, label: `${RBC_SESSION_LABELS[s]} Session` }))}
        />

        <div className="space-y-3 pt-4 border-t border-[var(--border)]">
          <span className="block text-[12px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Download · Day {day} · {RBC_SESSION_LABELS[session]} Session
          </span>
          <div className="grid grid-cols-2 gap-2">
            {ORIENTATIONS.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => handleDownloadOne(o)}
                disabled={isRendering || !previews[o]}
                className={primaryButtonClass}
              >
                <DownloadIcon />
                {o === 'landscape' ? 'Landscape' : 'Portrait'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleDownloadAll}
            disabled={isZipping}
            className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[var(--brand-red)] text-[var(--brand-red)] hover:bg-[var(--brand-red-soft)] disabled:opacity-60 disabled:cursor-wait text-[15px] font-semibold transition-colors active:scale-[0.98]"
          >
            <DownloadIcon />
            {isZipping ? 'Building ZIP…' : 'All days & sessions (ZIP)'}
          </button>
          <p className="text-[13px] text-[var(--text-faint)]">
            The ZIP has all 12 PNGs, sorted into DAY 1–3 › Morning / Evening Session folders.
          </p>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        {ORIENTATIONS.map((o) => {
          const preview = previews[o];
          return (
            <div key={o} className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-[var(--text)] capitalize">
                  {o} <span className="font-normal text-[var(--text-faint)]">{o === 'landscape' ? '1620×1080' : '2400×3000'}</span>
                </h3>
              </div>
              <div
                className={`relative rounded-xl overflow-hidden bg-[#3d5a78] ${o === 'landscape' ? 'aspect-[1620/1080]' : 'aspect-[4/5]'}`}
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, rgba(255,255,255,.06) 25%, transparent 25%, transparent 75%, rgba(255,255,255,.06) 75%), linear-gradient(45deg, rgba(255,255,255,.06) 25%, transparent 25%, transparent 75%, rgba(255,255,255,.06) 75%)',
                  backgroundSize: '24px 24px',
                  backgroundPosition: '0 0, 12px 12px',
                }}
              >
                {preview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={preview.url}
                    alt={`${o} watermark preview`}
                    className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-200 ${isRendering ? 'opacity-70' : 'opacity-100'}`}
                  />
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDownloadOne(o)}
                disabled={isRendering || !preview}
                className={primaryButtonClass}
              >
                <DownloadIcon />
                Download {o === 'landscape' ? 'Landscape' : 'Portrait'} PNG
              </button>
            </div>
          );
        })}
        <p className="xl:col-span-2 text-[13px] text-[var(--text-faint)]">
          The watermark is transparent. The blue checkerboard is only there so you can see it.
        </p>
      </section>

      {error && (
        <div
          role="alert"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-md px-4 py-3 rounded-xl bg-[var(--surface-raised)] border border-[var(--brand-red)] text-[14px] text-[var(--text)] shadow-lg"
        >
          {error}
        </div>
      )}
    </div>
  );
}
