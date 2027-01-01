import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { LANDING_LANGUAGES } from "../shared/lib/languageAlternates";
import config from "../next.config";

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

describe("public reviewer information", () => {
  it("does not load or allow the expired LiveChat widget", async () => {
    expect(
      existsSync(fileURLToPath(new URL("../shared/components/LandingLiveChat.tsx", import.meta.url))),
    ).toBe(false);
    const landing = read("../app/(marketing)/page.tsx");
    expect(landing).not.toMatch(/livechat|19961971/i);
    expect(JSON.stringify(await config.headers!())).not.toMatch(/livechat|text[.]com|files-text/i);
  });

  it("declares separate Indonesian and English landing URLs", () => {
    expect(LANDING_LANGUAGES).toEqual({
      id: "https://careerpack.org/",
      en: "https://careerpack.org/en",
      "x-default": "https://careerpack.org/",
    });
    for (const path of ["../app/(marketing)/page.tsx", "../app/en/page.tsx"]) {
      expect(read(path)).toContain("languages: LANDING_LANGUAGES");
    }
    expect(read("../app/en/page.tsx")).toContain('canonical: "/en"');
  });

  it("links both public footers to Manef and keeps email support", () => {
    for (const path of ["../shared/components/layout/MarketingFooter.tsx", "../app/en/page.tsx"]) {
      const source = read(path);
      expect(source).toContain('href="https://manef.dev"');
      expect(source).toContain("mailto:support@careerpack.org");
    }
  });
});
