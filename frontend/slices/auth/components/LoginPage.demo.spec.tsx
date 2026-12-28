import { Children, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { LoginPage } from "./LoginPage";

const { push, demo, trigger } = vi.hoisted(() => ({
  push: vi.fn(),
  demo: vi.fn(),
  trigger: { click: undefined as (() => Promise<void>) | undefined },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@convex-dev/auth/react", () => ({ useAuthActions: () => ({}) }));
vi.mock("@/shared/hooks/useAuth", () => ({ useAuth: () => ({ loginAsDemo: demo }) }));
vi.mock("@/shared/lib/notify", () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/shared/containers/AuthShell", () => ({
  AuthShell: ({ children }: { children: ReactNode }) => children,
}));
// Exercise the handler actually bound to the guest button without an auth service.
vi.mock("@/shared/components/ui/button", () => ({
  Button: ({ children, onClick }: { children: ReactNode; onClick?: () => Promise<void> }) => {
    if (Children.toArray(children).includes("Masuk sebagai Tamu")) trigger.click = onClick;
    return <button>{children}</button>;
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  trigger.click = undefined;
});

async function enterDemo(search: string) {
  renderToStaticMarkup(<LoginPage />);
  expect(trigger.click).toBeTypeOf("function");
  vi.stubGlobal("window", { location: { search } });
  await trigger.click!();
  expect(demo).toHaveBeenCalledOnce();
}

it.each([
  ["?redirect=%2Fdashboard%2Fcv", "/dashboard/cv"],
  ["?redirect=%2Fdashboard%2Fapplications", "/dashboard/applications"],
  ["", "/dashboard"],
  ["?redirect=https%3A%2F%2Fexample.invalid", "/dashboard"],
])("keeps a safe destination when a guest starts the demo from %s", async (search, path) => {
  demo.mockResolvedValueOnce({ ok: true });
  await enterDemo(search);
  expect(push).toHaveBeenCalledExactlyOnceWith(path);
});

it("stays on the sign-in page when the local demo fails", async () => {
  demo.mockResolvedValueOnce({ ok: false, error: "Demo tidak tersedia" });
  await enterDemo("?redirect=%2Fdashboard%2Fcv");
  expect(push).not.toHaveBeenCalled();
});
