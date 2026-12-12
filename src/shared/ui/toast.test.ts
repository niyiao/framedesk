import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";

import { toastError, toastLoading, toastSuccess } from "./toast";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
  },
}));

describe("toast helpers", () => {
  it("success toasts auto-dismiss after the standard duration", () => {
    toastSuccess("Saved");

    expect(toast.success).toHaveBeenCalledWith("Saved", { duration: 4000 });
  });

  it("error toasts stick around longer and can be closed manually", () => {
    toastError("Publish failed");

    expect(toast.error).toHaveBeenCalledWith("Publish failed", {
      duration: 8000,
      closeButton: true,
    });
  });

  it("passes options through, so a loading toast resolves in place", () => {
    toastSuccess("Saved", { id: 7 });
    toastError("Publish failed", { id: 7 });

    expect(toast.success).toHaveBeenCalledWith("Saved", {
      duration: 4000,
      id: 7,
    });
    expect(toast.error).toHaveBeenCalledWith("Publish failed", {
      duration: 8000,
      closeButton: true,
      id: 7,
    });
  });

  it("loading toasts bake in no duration — they persist until resolved", () => {
    toastLoading("Publishing…");

    expect(toast.loading).toHaveBeenCalledWith("Publishing…", {});
  });
});
