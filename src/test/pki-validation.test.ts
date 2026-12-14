import { describe, expect, it } from "vitest";
import { pkiValidationResponse } from "@/lib/pki-validation";

const url = "https://mvp.qpi.money/.well-known/pki-validation/01a26f63-a273-7d82-b3ef-9b409749c3d1.txt";

describe("pkiValidationResponse", () => {
  it("serves the known validation file as plain text", async () => {
    const res = pkiValidationResponse(new Request(url));
    expect(res?.status).toBe(200);
    expect(res?.headers.get("content-type")).toContain("text/plain");
    expect(await res?.text()).toBe("j5Ja7Hv4XHu4foRVQVMwE0p0smY");
  });

  it("answers HEAD without a body", async () => {
    const res = pkiValidationResponse(new Request(url, { method: "HEAD" }));
    expect(res?.status).toBe(200);
    expect(await res?.text()).toBe("");
  });

  it("passes unknown files, other paths and non-GET methods through", () => {
    expect(pkiValidationResponse(new Request("https://mvp.qpi.money/.well-known/pki-validation/other.txt"))).toBeNull();
    expect(pkiValidationResponse(new Request("https://mvp.qpi.money/discover"))).toBeNull();
    expect(pkiValidationResponse(new Request(url, { method: "POST" }))).toBeNull();
  });
});
