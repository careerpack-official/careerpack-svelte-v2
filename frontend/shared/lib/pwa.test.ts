import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function setup(readyState: DocumentReadyState, address = "https://app.example.test") {
  const target = Object.assign(new EventTarget(), { location: new URL(address) });
  const register = vi.fn().mockResolvedValue({});
  vi.stubGlobal("window", target);
  vi.stubGlobal("document", { readyState });
  vi.stubGlobal("navigator", { serviceWorker: { register } });
  const { registerServiceWorker } = await import("./pwa");
  return { start: registerServiceWorker, register, load: () => target.dispatchEvent(new Event("load")) };
}

it("registers once when hydration finished after the load event", async () => {
  const { start, register } = await setup("complete");
  start();
  start();
  expect(register).toHaveBeenCalledExactlyOnceWith("/sw.js", { scope: "/" });
});

it("deduplicates early calls and uses a one-time load handler", async () => {
  const { start, register, load } = await setup("interactive", "http://127.0.0.1:3212");
  start();
  start();
  expect(register).not.toHaveBeenCalled();
  load();
  load();
  expect(register).toHaveBeenCalledTimes(1);
});

it("allows a later mount to retry a rejected registration", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const { start, register } = await setup("complete");
  register.mockRejectedValueOnce(new Error("offline"));
  start();
  await Promise.resolve();
  start();
  expect(register).toHaveBeenCalledTimes(2);
});

it("does not register on insecure non-local origins", async () => {
  const { start, register, load } = await setup("complete", "http://app.example.test");
  start();
  load();
  expect(register).not.toHaveBeenCalled();
});

it("does nothing in an SSR process", async () => {
  const { registerServiceWorker } = await import("./pwa");
  expect(() => registerServiceWorker()).not.toThrow();
});
