import type { Metadata } from 'next';

import { CciLogo } from '@/components/CciLogo';
import { RbcWatermarkForm } from '@/components/RbcWatermarkForm';

export const metadata: Metadata = {
  title: 'RBC 26 Streaming Centre Watermarks',
  description: 'Create the RBC 26 watermark for your livestream centre.',
};

export default function RbcPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col selection:bg-[var(--brand-red-soft)] selection:text-[var(--brand-red)]">
      <header className="h-14 md:h-16 border-b border-[var(--border)] bg-[var(--surface)] px-4 md:px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <div className="text-[var(--brand-red)]">
            <CciLogo width={72} height={35} />
          </div>
          <div className="w-[1px] h-5 bg-[var(--border)] hidden sm:block"></div>
          <h1 className="text-[14px] font-semibold text-[var(--text)] tracking-tight hidden sm:block">
            RBC 26 · Streaming Centre Watermarks
          </h1>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 md:p-8">
        <RbcWatermarkForm />
      </main>
    </div>
  );
}
