import { useSyncExternalStore } from "react";

export type AuthUser = {
  email: string;
  full_name: string;
  role: string;
  access_token: string;
  isDemoOffline?: boolean;
};

export type PlanId = "starter" | "pro" | "enterprise";

export type SubscriptionPlan = {
  id: PlanId;
  name: string;
  priceInr: number;
  billingCycle: string;
  tagline: string;
  features: string[];
  popular?: boolean;
};

export type DemoPaymentReceipt = {
  transactionId: string;
  planId: PlanId;
  planName: string;
  amountInr: number;
  method: "card" | "upi" | "netbanking";
  methodDetail: string;
  userEmail: string;
  paidAt: string;
  status: "SUCCESS";
};

export type AuthSessionSnapshot = {
  mounted: boolean;
  user: AuthUser | null;
  subscription: DemoPaymentReceipt | null;
  receipts: DemoPaymentReceipt[];
};

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "starter",
    name: "Starter",
    priceInr: 0,
    billingCycle: "Free",
    tagline: "For individual growers testing fruit grading",
    features: [
      "Up to 100 single-image inspections / mo",
      "YOLO11n Guava defect bounding boxes",
      "Class A / B / C instant grading",
    ],
  },
  {
    id: "pro",
    name: "Pro Agri-Pack",
    priceInr: 999,
    billingCycle: "/ month",
    tagline: "For packhouses, farms & research labs",
    popular: true,
    features: [
      "Unlimited Guava & Banana inspections",
      "Frame-synced video & live webcam detection",
      "ByteTrack conveyor tracking & CSV/PDF reports",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise Factory",
    priceInr: 4999,
    billingCycle: "/ month",
    tagline: "For automated multi-lane sorting lines",
    features: [
      "3-lane factory conveyor simulation & API",
      "Custom YAML grading threshold rules",
      "Multi-operator admin console & priority SLA",
    ],
  },
];

const AUTH_STORAGE_KEY = "guava_auth_session";
const SUBSCRIPTION_STORAGE_KEY = "guava_demo_subscription";
const RECEIPTS_STORAGE_KEY = "guava_demo_receipts";
export const AUTH_CHANGE_EVENT = "guava-auth-change";

const SERVER_SNAPSHOT: AuthSessionSnapshot = {
  mounted: false,
  user: null,
  subscription: null,
  receipts: [],
};

let cachedClientSnapshot: AuthSessionSnapshot | null = null;

function readStorageSnapshot(): AuthSessionSnapshot {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  let user: AuthUser | null = null;
  let subscription: DemoPaymentReceipt | null = null;
  let receipts: DemoPaymentReceipt[] = [];

  try {
    const rawUser = localStorage.getItem(AUTH_STORAGE_KEY);
    user = rawUser ? (JSON.parse(rawUser) as AuthUser) : null;
  } catch {
    user = null;
  }

  try {
    const rawSub = localStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
    subscription = rawSub ? (JSON.parse(rawSub) as DemoPaymentReceipt) : null;
  } catch {
    subscription = null;
  }

  try {
    const rawReceipts = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    receipts = rawReceipts ? (JSON.parse(rawReceipts) as DemoPaymentReceipt[]) : [];
  } catch {
    receipts = [];
  }

  return { mounted: true, user, subscription, receipts };
}

function getClientSnapshot(): AuthSessionSnapshot {
  if (!cachedClientSnapshot) {
    cachedClientSnapshot = readStorageSnapshot();
  }
  return cachedClientSnapshot;
}

function getServerSnapshot(): AuthSessionSnapshot {
  return SERVER_SNAPSHOT;
}

function emitAuthChange() {
  if (typeof window !== "undefined") {
    cachedClientSnapshot = readStorageSnapshot();
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

function subscribeAuthStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = () => {
    cachedClientSnapshot = readStorageSnapshot();
    callback();
  };
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useAuthSession(): AuthSessionSnapshot {
  return useSyncExternalStore(
    subscribeAuthStore,
    getClientSnapshot,
    getServerSnapshot
  );
}

export function setStoredAuthUser(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    emitAuthChange();
  } catch {
    // Ignore storage quota errors
  }
}

export function saveDemoSubscription(receipt: DemoPaymentReceipt): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(receipt));
    const existingRaw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    const existing: DemoPaymentReceipt[] = existingRaw
      ? JSON.parse(existingRaw)
      : [];
    localStorage.setItem(
      RECEIPTS_STORAGE_KEY,
      JSON.stringify([receipt, ...existing].slice(0, 20))
    );
    emitAuthChange();
  } catch {
    // Ignore storage errors
  }
}

export function clearDemoSubscription(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SUBSCRIPTION_STORAGE_KEY);
    emitAuthChange();
  } catch {
    // Ignore
  }
}
