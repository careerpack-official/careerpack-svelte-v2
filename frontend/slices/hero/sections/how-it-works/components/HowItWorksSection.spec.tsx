import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ROUTES, loginRedirect, postLoginTarget } from "@/shared/lib/routes";
import { HeroSection } from "../../hero/components/HeroSection";
import { HowItWorksSection } from "./HowItWorksSection";

vi.mock("../../hero/hooks/useHeroActions", () => ({
  useHeroActions: () => ({ isDemoLoading: false, handleDemo: vi.fn() }),
}));

const guide = renderToStaticMarkup(<HowItWorksSection />);
const links = [...guide.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);

it("links the hero to a focusable five-step guide in the initial HTML", () => {
  const hero = renderToStaticMarkup(<HeroSection onGetStarted={vi.fn()} />);
  expect(hero).toContain('href="#cara-kerja"');
  expect(hero).toContain("Lihat 5 langkah");
  expect(hero).toContain("Ilustrasi fitur");
  expect(hero.match(/Buka demo dengan data contoh/g)).toHaveLength(3);
  expect(guide).toMatch(/<section [^>]*id="cara-kerja"[^>]*tabindex="-1"/i);
  expect(guide.match(/<li /g)).toHaveLength(5);
});

it("keeps the public guides anonymous and carries the seven tools through sign-in in order", () => {
  const d = ROUTES.dashboard;
  const tools = [d.cv, d.roadmap, d.matcher, d.applications, d.interview, d.calculator, d.checklist];
  expect(links.filter((href) => !href.startsWith("/login"))).toEqual(["/roadmap", "/dokumen"]);
  const privateLinks = links.filter((href) => href.startsWith("/login"));
  expect(privateLinks).toEqual(tools.map(loginRedirect));
  expect(privateLinks.map((href) =>
    postLoginTarget(new URL(href, "https://example.invalid").searchParams.get("redirect")),
  )).toEqual(tools);
  expect(guide.match(/perlu masuk/g)).toHaveLength(tools.length);
});

it("identifies the optional illustration and shows how the monthly balance is calculated", () => {
  expect(guide).toMatch(/<details[^>]*><summary[^>]*>Contoh anggaran bulanan/);
  expect(guide).toContain("Angka ilustrasi");
  const amounts = [...guide.matchAll(/Rp([\d.]+)/g)].map((m) => Number(m[1].replaceAll(".", "")));
  expect(amounts).toHaveLength(3);
  expect(amounts[0] - amounts[1]).toBe(amounts[2]);
  expect(guide).not.toMatch(/S\$|COMPASS|Employment Pass/);
});
