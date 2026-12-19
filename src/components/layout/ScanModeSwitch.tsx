import { ScanText, ShieldCheck } from 'lucide-react';

interface ScanModeSwitchProps {
  hdEnabled: boolean;
  onChange: (hdEnabled: boolean) => void;
  size?: 'sm' | 'md';
}

/**
 * Tactile light-mode toggle switch:
 * - Left: Offline Scan (default, on-device)
 * - Center: Sliding toggle knob
 * - Right: HD Scan (optional enhanced text scan)
 */
export function ScanModeSwitch({ hdEnabled, onChange, size = 'sm' }: ScanModeSwitchProps) {
  const outerPad =
    size === 'md' ? 'px-3.5 py-2 gap-3 text-xs sm:text-[13px]' : 'px-3 py-1.5 gap-2.5 text-xs';

  return (
    <div
      role="group"
      aria-label="Choose screenshot scan mode"
      className={`inline-flex items-center rounded-full bg-white border border-[#E2E8F0] shadow-[0_6px_16px_-10px_rgba(15,23,42,0.12)] ${outerPad}`}
    >
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`inline-flex items-center gap-1.5 font-semibold transition cursor-pointer ${
          !hdEnabled ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#475569]'
        }`}
      >
        <ShieldCheck className={`w-4 h-4 ${!hdEnabled ? 'text-[#059669]' : 'text-[#94A3B8]'}`} />
        <span>Offline Scan</span>
      </button>

      <button
        type="button"
        role="switch"
        aria-checked={hdEnabled}
        aria-label={hdEnabled ? 'Switch to Offline Scan' : 'Switch to HD Scan'}
        onClick={() => onChange(!hdEnabled)}
        className={`relative inline-flex items-center w-12 h-6.5 rounded-full border transition-colors duration-200 cursor-pointer shrink-0 ${
          hdEnabled
            ? 'bg-[#0066FF] border-[#0066FF]'
            : 'bg-[#E2E8F0] border-[#CBD5E1]'
        }`}
      >
        <span
          className={`inline-block w-4.5 h-4.5 rounded-full shadow-xs transform transition-transform duration-200 bg-white ${
            hdEnabled ? 'translate-x-6' : 'translate-x-0.5'
          }`}
        />
      </button>

      <button
        type="button"
        onClick={() => onChange(true)}
        className={`inline-flex items-center gap-1.5 font-semibold transition cursor-pointer ${
          hdEnabled ? 'text-[#0066FF]' : 'text-[#64748B] hover:text-[#0066FF]'
        }`}
      >
        <ScanText className={`w-4 h-4 ${hdEnabled ? 'text-[#0066FF]' : 'text-[#94A3B8]'}`} />
        <span>HD Scan</span>
      </button>
    </div>
  );
}
