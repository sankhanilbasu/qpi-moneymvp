import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { trustFromActivity } from "./activity-trust";
import type { Fulfilment } from "./commitments";
import { discoveryProducers, initialsOf, type CategoryId, type DiscoveryProducer, type ProducerOffer } from "./discovery";
import { useSandbox, type SandboxState } from "./sandbox-store";
import { useCloudStatus } from "./cloud-sync";

export const OWN_ID = "me";
const detail = (schedule: string, f: Fulfilment) => `${schedule} · ${f === "delivery" ? "Delivery" : "Pickup"}`;

/** Other members' published storefronts, loaded from Lovable Cloud. */
export interface MemberStorefront { id: string; owner_id: string; name: string; category: string; lat: number; lng: number; description: string; cover_url: string | null; video_url: string | null; offers: ProducerOffer[] }
export async function fetchMemberStorefronts(): Promise<MemberStorefront[]> {
  const [{ data: fronts, error }, { data: offers, error: oErr }] = await Promise.all([
    supabase.from("storefronts").select("*").order("updated_at", { ascending: false }).limit(200),
    supabase.from("offers").select("*").eq("paused", false).order("created_at", { ascending: false }).limit(1000),
  ]);
  if (error || oErr) throw new Error("Couldn't load storefronts.");
  return (fronts ?? []).map(f => ({ ...f, offers: (offers ?? []).filter(o => o.owner_id === f.owner_id).map(o => ({ id: o.id, name: o.title, price: Number(o.price), wholesale: o.wholesale_price != null && o.wholesale_min_units != null ? { price: Number(o.wholesale_price), minUnits: o.wholesale_min_units } : undefined, detail: detail(o.schedule, o.fulfilment as Fulfilment), fulfilment: o.fulfilment as Fulfilment, photo: o.photo_url ?? undefined, video: o.video_url ?? undefined })) })).filter(f => f.offers.length);
}

/** Demo listings, other members' storefronts, and the signed-in user's own storefront. */
export function allProducers(s: SandboxState, now: number, members: MemberStorefront[] = [], ownerId: string | null = null): DiscoveryProducer[] {
  const others: DiscoveryProducer[] = members.filter(m => m.owner_id !== ownerId).map(m => ({
    kind: "member", id: `m-${m.id}`, name: m.name, initials: initialsOf(m.name), category: m.category as CategoryId, position: [m.lat, m.lng], distance: "Member storefront",
    trust: trustFromActivity([], now), description: m.description, offers: m.offers, photo: m.cover_url ?? undefined, video: m.video_url ?? m.offers.find(o => o.video)?.video,
  }));
  const live = s.offers.filter(o => !o.paused);
  if (!s.storefront || !live.length) return [...others, ...discoveryProducers];
  const own: DiscoveryProducer = {
    kind: "own", id: OWN_ID, name: s.storefront.name, initials: initialsOf(s.storefront.name), category: s.storefront.category,
    position: s.storefront.position, distance: "Your storefront", trust: trustFromActivity(s.commitments, now), description: s.storefront.description,
    photo: s.storefront.cover, video: s.storefront.video ?? live.find(o => o.video)?.video,
    offers: live.map(o => ({ id: o.id, name: o.title, price: o.price, wholesale: o.wholesale, detail: detail(o.schedule, o.fulfilment), fulfilment: o.fulfilment, photo: o.photo, video: o.video })),
  };
  return [own, ...others, ...discoveryProducers];
}
export function useProducers() {
  const s = useSandbox();
  const { userId } = useCloudStatus();
  const { data } = useQuery({ queryKey: ["member-storefronts"], queryFn: fetchMemberStorefronts, staleTime: 30_000 });
  return useMemo(() => allProducers(s, Date.now(), data ?? [], userId), [s, data, userId]);
}
export function useMyTrust() {
  const s = useSandbox();
  return useMemo(() => trustFromActivity(s.commitments, Date.now()), [s.commitments]);
}
