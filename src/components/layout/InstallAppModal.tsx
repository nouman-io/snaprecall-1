import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DevicePlatform } from '../../hooks/usePwaInstall';

type IosBrowser = 'safari' | 'chrome' | 'edge' | 'firefox' | 'inapp';

function detectIosBrowser(): IosBrowser {
  if (typeof navigator === 'undefined') return 'safari';
  const ua = navigator.userAgent || '';
  if (/FBAN|FBAV|Instagram|Line\/|MicroMessenger|Twitter|TikTok|Snapchat|WhatsApp/i.test(ua)) {
    return 'inapp';
  }
  if (/CriOS/i.test(ua)) return 'chrome';
  if (/EdgiOS/i.test(ua)) return 'edge';
  if (/FxiOS/i.test(ua)) return 'firefox';
  return 'safari';
}

function detectIsIpad(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad/i.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  platform: DevicePlatform;
  canNativeInstall: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
  apkDownloadUrl?: string;
}

const DEFAULT_APK_URL =
  'https://github.com/mdtalhadev1/snaprecall/releases/download/latest/SnapRecall.apk';

export function InstallAppModal({
  open,
  onClose,
  platform,
  canNativeInstall,
  onTriggerNativeInstall,
  apkDownloadUrl = DEFAULT_APK_URL,
}: InstallAppModalProps) {
  const [activeTab, setActiveTab] = useState<'android' | 'ios'>(
    platform === 'ios' ? 'ios' : 'android'
  );
  const [installSuccess, setInstallSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [iosBrowser] = useState<IosBrowser>(() => detectIosBrowser());
  const [isIpad] = useState<boolean>(() => detectIsIpad());

  useEffect(() => {
    if (!open) return;
    setActiveTab(platform === 'ios' ? 'ios' : 'android');
  }, [open, platform]);

  if (!open) return null;

  const canShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleInstallClick = async () => {
    const accepted = await onTriggerNativeInstall();
    if (accepted) setInstallSuccess(true);
  };

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (!canShare) return;
    try {
      await navigator.share({
        title: 'SnapRecall',
        text: 'Install SnapRecall on your home screen',
        url: window.location.href,
      });
    } catch {
      // User dismissed share sheet — ignore silently.
    }
  };

  return (
    <div
      className="sr-snap-backdrop fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Brief white camera shutter flash */}
      <div
        aria-hidden="true"
        className="sr-snap-flash fixed inset-0 bg-white pointer-events-none z-50"
      />
      <div
        className="relative w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Viewfinder focus brackets matching SnapRecall logo */}
        <div
          aria-hidden="true"
          className="sr-snap-reticle pointer-events-none absolute -inset-2.5 z-10"
        >
          <span className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white rounded-tl-xl" />
          <span className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white rounded-tr-xl" />
          <span className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white rounded-bl-xl" />
          <span className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white rounded-br-xl" />
        </div>
        <div className="sr-snap-card w-full max-h-[90svh] overflow-y-auto rounded-2xl bg-white border border-[#E2E8F0] shadow-xl text-[#0F172A]">
        <div className="px-5 pt-5 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/favicon.png"
              alt="SnapRecall"
              className="w-9 h-9 rounded-lg object-contain border border-[#E2E8F0] p-1"
            />
            <h3 className="text-base font-semibold tracking-tight text-[#0F172A]">
              Install SnapRecall
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1F5F9]">
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className={`py-1.5 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF]/40 ${
                activeTab === 'android'
                  ? 'bg-[#0066FF] hover:bg-[#0052CC] text-white shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Android &amp; Desktop
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ios')}
              className={`py-1.5 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF]/40 ${
                activeTab === 'ios'
                  ? 'bg-[#0066FF] hover:bg-[#0052CC] text-white shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Share className="w-3.5 h-3.5" /> iPhone &amp; iPad
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3">
          {installSuccess ? (
            <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-5 text-center space-y-1.5">
              <CheckCircle2 className="w-7 h-7 text-[#059669] mx-auto" />
              <p className="font-semibold text-[#059669] text-sm">Installed</p>
              <p className="text-xs text-[#475569]">
                Open SnapRecall from your home screen or app drawer.
              </p>
            </div>
          ) : activeTab === 'android' ? (
            <>
              <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#0F172A]">Web app</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#475569] font-medium">
                    Browser &amp; Desktop
                  </span>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Add SnapRecall to your home screen or desktop.
                </p>
                {canNativeInstall ? (
                  <button
                    type="button"
                    onClick={() => void handleInstallClick()}
                    className="w-full py-2 px-4 rounded-lg bg-[#0066FF] hover:bg-[#0052CC] text-white font-medium text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Install
                  </button>
                ) : (
                  <p className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-[11px] text-[#64748B]">
                    Open in <strong className="text-[#0F172A] font-medium">Chrome</strong> or{' '}
                    <strong className="text-[#0F172A] font-medium">Edge</strong> to install
                    directly.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#0F172A]">Android APK</span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0066FF] border border-blue-200">
                    Recommended for Android
                  </span>
                </div>
                <p className="text-xs text-[#64748B]">
                  Download the installer directly for Android.
                </p>
                {apkDownloadUrl ? (
                  <a
                    href={apkDownloadUrl}
                    download
                    className="sr-liquid-btn sr-apk-btn w-full py-2.5 px-4 rounded-lg text-white font-semibold text-xs flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF]/40"
                  >
                    <Download className="sr-download-icon w-3.5 h-3.5" /> Download APK
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full py-2 px-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#94A3B8] font-medium text-xs flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Download className="w-3.5 h-3.5" /> APK unavailable
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#0F172A]">
                  {isIpad ? 'Add to iPad Home Screen' : 'Add to iPhone Home Screen'}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#475569] font-medium">
                  iOS / iPadOS
                </span>
              </div>

              {iosBrowser === 'inapp' ? (
                <div className="space-y-2">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A]">
                    <ExternalLink className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#92400E]">
                      You&apos;re inside an in-app browser. Tap the menu (<strong>⋯</strong>) and
                      choose <strong>Open in Safari</strong> (or copy the link below).
                    </p>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-[#F8FAFC]">
                    <PlusSquare className="w-4 h-4 text-[#475569] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#0F172A]">
                      In Safari, tap <strong>Share</strong> → <strong>Add to Home Screen</strong>{' '}
                      → <strong>Add</strong>.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-[#F8FAFC]">
                    <Share className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#0F172A]">
                      {iosBrowser === 'chrome' || iosBrowser === 'edge' ? (
                        <>
                          Tap <strong className="font-semibold">Share</strong> in the address bar
                          (top right).
                        </>
                      ) : iosBrowser === 'firefox' ? (
                        <>
                          Open the menu (<strong>☰</strong>) and tap{' '}
                          <strong className="font-semibold">Share</strong>.
                        </>
                      ) : (
                        <>
                          Tap <strong className="font-semibold">Share</strong> in Safari&apos;s{' '}
                          {isIpad ? 'top' : 'bottom'} toolbar.
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-lg bg-[#F8FAFC]">
                    <PlusSquare className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#0F172A]">
                      Scroll down and tap{' '}
                      <strong className="font-semibold">Add to Home Screen</strong>, then tap{' '}
                      <strong className="font-semibold">Add</strong>.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                {canShare && iosBrowser !== 'inapp' && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#0066FF] hover:bg-[#0052CC] text-white font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Share className="w-3.5 h-3.5" /> Open Share Menu
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className={`${
                    canShare && iosBrowser !== 'inapp' ? 'shrink-0 px-3' : 'w-full px-4'
                  } py-2 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#0F172A] font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#059669]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#475569]" /> Copy Link
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[#64748B] leading-relaxed">
                Apple doesn&apos;t allow 1-click installs or APK files on iOS/iPadOS — once added,
                SnapRecall launches full-screen offline.
              </p>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
