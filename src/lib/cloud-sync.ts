import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { CategoryId } from "./discovery";
import type { Fulfilment } from "./commitments";
import { clearSandbox, empty, getState, replaceState, subscribe, type IdStatus, type Offer, type SandboxState } from "./sandbox-store";

/** Keeps the sandbox store in sync with Lovable Cloud for the signed-in account. */
export interface CloudStatus { ready: boolean; userId: string | null }
const SERVER_STATUS: CloudStatus = { ready: false, userId: null };
let status: CloudStatus = SERVER_STATUS;
const statusListeners = new Set<() => void>();
function setStatus(next: CloudStatus) { status = next; statusListeners.forEach(l => l()); }
export const getCloudStatus = () => status;
export const useCloudStatus = () => useSyncExternalStore(cb => { statusListeners.add(cb); return () => statusListeners.delete(cb); }, () => status, () => SERVER_STATUS);

let started = false;
let hydrating = false;
let pushedOfferIds = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;

export function startCloudSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase.auth.onAuthStateChange((_event, session) => {
    const uid = session?.user.id ?? null;
    if (status.ready && uid === status.userId) return;
    if (!uid) { clearSandbox(); pushedOfferIds = new Set(); setStatus({ ready: true, userId: null }); return; }
    const email = session?.user.email ?? "";
    setTimeout(() => { void hydrate(uid, email); }, 0);
  });
  subscribe(() => { if (!hydrating && status.userId) schedulePush(); });
}

async function hydrate(uid: string, email: string) {
  hydrating = true;
  try {
    const [profile, storefront, offers, activity] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      supabase.from("storefronts").select("*").eq("owner_id", uid).maybeSingle(),
      supabase.from("offers").select("*").eq("owner_id", uid).order("created_at", { ascending: false }),
      supabase.from("user_activity").select("data").eq("user_id", uid).maybeSingle(),
    ]);
    const p = profile.data;
    const sf = storefront.data;
    const act = (activity.data?.data ?? {}) as Partial<SandboxState>;
    const base = empty();
    const next: SandboxState = {
      ...base,
      user: { name: p?.name || email.split("@")[0] || "Guest", email: p?.email || email, avatar: p?.avatar_url ?? undefined, home: p?.home_lat != null && p.home_lng != null ? [p.home_lat, p.home_lng] : undefined, idStatus: (p?.id_status ?? "none") as IdStatus, idFileName: p?.id_file_name ?? undefined, onboarded: p?.onboarded ?? false },
      storefront: sf ? { name: sf.name, category: sf.category as CategoryId, position: [sf.lat, sf.lng], description: sf.description, cover: sf.cover_url ?? undefined, video: sf.video_url ?? undefined } : null,
      offers: (offers.data ?? []).map(o => ({ id: o.id, title: o.title, price: Number(o.price), wholesale: o.wholesale_price != null && o.wholesale_min_units != null ? { price: Number(o.wholesale_price), minUnits: o.wholesale_min_units } : undefined, photo: o.photo_url ?? undefined, video: o.video_url ?? undefined, description: o.description, fulfilment: o.fulfilment as Fulfilment, schedule: o.schedule, paused: o.paused, createdAt: new Date(o.created_at).getTime() })),
      threads: act.threads ?? [], messages: act.messages ?? [], commitments: act.commitments ?? [], wallet: act.wallet ?? base.wallet, likes: act.likes ?? [],
    };
    pushedOfferIds = new Set(next.offers.map(o => o.id));
    replaceState(next);
  } catch { toast.error("Couldn't load your account. Check your connection and reload."); }
  finally { hydrating = false; }
  setStatus({ ready: true, userId: uid });
}

function schedulePush() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void push(); }, 500);
}

const offerRow = (uid: string, o: Offer) => ({ id: o.id, owner_id: uid, title: o.title, price: o.price, wholesale_price: o.wholesale?.price ?? null, wholesale_min_units: o.wholesale?.minUnits ?? null, photo_url: o.photo ?? null, video_url: o.video ?? null, description: o.description, fulfilment: o.fulfilment, schedule: o.schedule, paused: o.paused, created_at: new Date(o.createdAt).toISOString() });

async function push() {
  const uid = status.userId;
  const s = getState();
  if (!uid || !s.user) return;
  const u = s.user;
  const jobs: PromiseLike<{ error: unknown }>[] = [
    supabase.from("profiles").upsert({ id: uid, name: u.name, email: u.email, avatar_url: u.avatar ?? null, home_lat: u.home?.[0] ?? null, home_lng: u.home?.[1] ?? null, id_status: u.idStatus, id_file_name: u.idFileName ?? null, onboarded: u.onboarded }),
    supabase.from("user_activity").upsert({ user_id: uid, data: JSON.parse(JSON.stringify({ threads: s.threads, messages: s.messages, commitments: s.commitments, wallet: s.wallet, likes: s.likes })), updated_at: new Date().toISOString() }),
  ];
  if (s.storefront) {
    const f = s.storefront;
    jobs.push(supabase.from("storefronts").upsert({ owner_id: uid, name: f.name, category: f.category, lat: f.position[0], lng: f.position[1], description: f.description, cover_url: f.cover ?? null, video_url: f.video ?? null, updated_at: new Date().toISOString() }, { onConflict: "owner_id" }));
  } else jobs.push(supabase.from("storefronts").delete().eq("owner_id", uid));
  if (s.offers.length) jobs.push(supabase.from("offers").upsert(s.offers.map(o => offerRow(uid, o))));
  const removed = [...pushedOfferIds].filter(id => !s.offers.some(o => o.id === id));
  if (removed.length) jobs.push(supabase.from("offers").delete().in("id", removed));
  const results = await Promise.all(jobs);
  if (results.some(r => r.error)) { console.error(results.map(r => r.error).filter(Boolean)); toast.error("Some changes couldn't be saved. They'll retry on your next change."); return; }
  pushedOfferIds = new Set(s.offers.map(o => o.id));
}
