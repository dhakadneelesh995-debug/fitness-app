import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useFitZone } from '../../store/useFitZoneStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useFitZone();
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 top-16 z-50 flex w-full max-w-sm flex-col gap-2 sm:top-5"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'error'
            ? AlertCircle
            : toast.tone === 'info'
              ? Info
              : CheckCircle2;
        const accent =
          toast.tone === 'error'
            ? 'text-red-400'
            : toast.tone === 'info'
              ? 'text-[#F4F5F6]'
              : 'text-[#A3FF12]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#171A1E] px-4 py-3 text-sm text-[#F4F5F6] shadow-xl animate-view-enter"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Icon className={`h-4 w-4 shrink-0 ${accent}`} aria-hidden="true" />
              <span className="truncate">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="shrink-0 text-[#9DA3AE] transition-colors hover:text-[#F4F5F6]"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
