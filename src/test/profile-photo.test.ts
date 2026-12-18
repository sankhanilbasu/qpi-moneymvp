import { afterEach, describe, expect, it } from "vitest";
import { clearSandbox, empty, getState, replaceState, updateUser } from "@/lib/sandbox-store";

afterEach(() => clearSandbox());

describe("Profile photo editing", () => {
  it("adds a photo to an account that skipped it during sign-up", () => {
    const user = { name: "Sam", email: "sam@example.com", idStatus: "none" as const, onboarded: true };
    replaceState({ ...empty(), user });
    updateUser({ avatar: "https://example.com/profile.jpg" });
    expect(getState().user).toEqual({ ...user, avatar: "https://example.com/profile.jpg" });
  });

  it("changes only the profile photo", () => {
    const user = { name: "Sam", email: "sam@example.com", idStatus: "none" as const, onboarded: true, avatar: "https://example.com/old.jpg" };
    replaceState({ ...empty(), user });
    updateUser({ avatar: "https://example.com/new.jpg" });
    expect(getState().user).toEqual({ ...user, avatar: "https://example.com/new.jpg" });
  });

  it("deletes the profile photo while retaining the account and its activity", () => {
    const user = { name: "Sam", email: "sam@example.com", idStatus: "none" as const, onboarded: true, avatar: "https://example.com/profile.jpg" };
    const original = { ...empty(), user, likes: ["offer-1"] };
    replaceState(original);
    updateUser({ avatar: undefined });
    expect(getState()).toEqual({ ...original, user: { ...user, avatar: undefined } });
  });
});