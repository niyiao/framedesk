import type { ReactNode } from "react";
import type { ExternalToast } from "sonner";
import { toast } from "sonner";

const SUCCESS_DURATION_MS = 4000;
// errors stick around twice as long and carry a close button
const ERROR_DURATION_MS = 8000;

// options spread last: pass { id } from toastLoading to resolve the loading
// toast in place instead of stacking a second one
export function toastSuccess(message: ReactNode, options: ExternalToast = {}) {
  return toast.success(message, { duration: SUCCESS_DURATION_MS, ...options });
}

export function toastError(message: ReactNode, options: ExternalToast = {}) {
  return toast.error(message, {
    duration: ERROR_DURATION_MS,
    closeButton: true,
    ...options,
  });
}

// loading toasts never auto-dismiss — resolve them with the helpers above
export function toastLoading(message: ReactNode, options: ExternalToast = {}) {
  return toast.loading(message, options);
}
