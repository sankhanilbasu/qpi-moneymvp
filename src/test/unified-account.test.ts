import { describe, expect, it } from "vitest";
import { allProducers, type MemberStorefront } from "@/lib/marketplace";
import { empty } from "@/lib/sandbox-store";

const member = (owner_id: string): MemberStorefront => ({ id: `s-${owner_id}`, owner_id, name: "Juhu Bakes", category: "kitchen", lat: 19.1, lng: 72.83, description: "Bakes", cover_url: null, video_url: null, offers: [{ id: "o1", name: "Cake", price: 500, detail: "", fulfilment: "pickup" }] });

describe("Discover shows every account's storefront", () => {
  it("lists other members' storefronts with no role check", () => {
    const list = allProducers(empty(), Date.now(), [member("other")], "me-user");
    expect(list.some(p => p.kind === "member" && p.name === "Juhu Bakes")).toBe(true);
  });
  it("does not list your own storefront twice", () => {
    const list = allProducers(empty(), Date.now(), [member("me-user")], "me-user");
    expect(list.some(p => p.kind === "member")).toBe(false);
  });
});
