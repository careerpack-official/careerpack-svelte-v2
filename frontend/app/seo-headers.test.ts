import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { isPrivatePath, middleware } from "../middleware";

function request(url: string, host?: string) {
  const req = new NextRequest(url);
  if (host) req.headers.set("host", host);
  return req;
}

describe("SEO response middleware", () => {
  it("marks dashboard, settings, auth and admin paths as private", () => {
    for (const path of [
      "/dashboard",
      "/dashboard/cv",
      "/dashboard/settings",
      "/dashboard/ai-settings",
      "/admin",
      "/api/health",
      "/login",
      "/forgot-password",
      "/reset-password/token",
      "/oauth/authorize",
      "/offline",
    ]) {
      expect(isPrivatePath(path), path).toBe(true);
    }

    for (const path of [
      "/",
      "/dokumen",
      "/roadmap",
      "/privacy",
      "/terms",
      "/rahman",
      "/dashboard-ish",
    ]) {
      expect(isPrivatePath(path), path).toBe(false);
    }
  });

  it("adds X-Robots-Tag: noindex, nofollow on private routes only", () => {
    const dashboard = middleware(
      request("https://careerpack.org/dashboard/settings"),
    );
    expect(dashboard.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const login = middleware(request("https://careerpack.org/login"));
    expect(login.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const home = middleware(request("https://careerpack.org/"));
    expect(home.headers.get("X-Robots-Tag")).toBeNull();

    const roadmap = middleware(request("https://careerpack.org/roadmap"));
    expect(roadmap.headers.get("X-Robots-Tag")).toBeNull();
  });

  it("301-redirects www.careerpack.org to the apex host preserving path and query", () => {
    const res = middleware(
      request(
        "https://www.careerpack.org/dokumen/singapura?utm_source=x&a=1",
        "www.careerpack.org",
      ),
    );
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe(
      "https://careerpack.org/dokumen/singapura?utm_source=x&a=1",
    );
  });

  it("does not redirect requests already on the apex host", () => {
    const res = middleware(
      request("https://careerpack.org/dokumen?x=1", "careerpack.org"),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });
});
