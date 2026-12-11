import { describe, expect, it } from "vitest";

import { normalizeUrl } from "@/lib/links";
import { normalizeUsername, validateUsername } from "@/lib/username";

describe("username rule: lowercase letters and digits only", () => {
  it("accepts lowercase letters and digits", () => {
    expect(validateUsername("yu2026")).toBeNull();
  });

  it("rejects uppercase, symbols, spaces and non-latin characters", () => {
    for (const bad of ["Yu2026", "yu_2026", "yu-2026", "yu 2026", "yu.tw", "小明123"]) {
      expect(validateUsername(bad)).not.toBeNull();
    }
  });

  it("rejects names that collide with the app's own pages", () => {
    expect(validateUsername("admin")).not.toBeNull();
    expect(validateUsername("auth")).not.toBeNull();
  });

  it("lowercases what the visitor typed", () => {
    expect(normalizeUsername("  YuChen ")).toBe("yuchen");
  });
});

describe("link urls", () => {
  it("adds https to a bare address", () => {
    expect(normalizeUrl("example.com/me")).toBe("https://example.com/me");
  });

  it("keeps http and https addresses", () => {
    expect(normalizeUrl("http://example.com")).toBe("http://example.com/");
  });

  it("rejects anything that is not a web address", () => {
    for (const bad of ["javascript:alert(1)", "data:text/html,hi", "ftp://example.com", "", "hello"]) {
      expect(normalizeUrl(bad)).toBeNull();
    }
  });
});
