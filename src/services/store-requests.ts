import { api } from "@/lib/api";
import type { StoreDraft } from "@/context/store-draft";

export type StoreRequestStatus = "new" | "building" | "transfer_sent" | "done" | "cancelled";

export type StoreRequest = {
  id: string;
  status: StoreRequestStatus;
  contact: string;
  note: string;
  draft: StoreDraft;
  shop: string | null;
  /** Message from the StorePilot team, shown to the user. */
  message: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminStoreRequest = StoreRequest & { user: { name: string; email: string } };

export const OPEN_STATUSES: StoreRequestStatus[] = ["new", "building", "transfer_sent"];

export const STATUS_LABELS: Record<StoreRequestStatus, string> = {
  new: "Received",
  building: "Building",
  transfer_sent: "Transfer sent",
  done: "Done",
  cancelled: "Cancelled",
};

export const getMyStoreRequest = () => api<{ request: StoreRequest | null }>("/store-request");
export const createStoreRequest = (body: { contact: string; note: string }) => api<{ request: StoreRequest }>("/store-request", { body });
export const cancelStoreRequest = () => api<{ request: StoreRequest }>("/store-request/cancel", { body: {} });

export const listStoreRequests = () => api<{ requests: AdminStoreRequest[] }>("/admin/store-requests");
export const updateStoreRequest = (id: string, body: { status?: StoreRequestStatus; shop?: string; message?: string }) =>
  api<{ request: StoreRequest }>(`/admin/store-requests/${encodeURIComponent(id)}`, { method: "PATCH", body });
