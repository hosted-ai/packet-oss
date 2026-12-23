import { describe, it, expect } from "vitest";
import { getClientIp } from "@/lib/ratelimit";

const ip = (headers: Record<string, string>) => getClientIp({ headers: new Headers(headers) });

describe("getClientIp", () => {
  it("uses the proxy-appended address, not client-supplied ones", () => {
    expect(ip({ "x-forwarded-for": "1.2.3.4, 203.0.113.9" })).toBe("203.0.113.9");
    expect(ip({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "203.0.113.9" })).toBe("203.0.113.9");
  });

  it("does not trust X-Real-IP on its own", () => {
    expect(ip({ "x-real-ip": "1.2.3.4" })).toBe("unknown");
  });
});
