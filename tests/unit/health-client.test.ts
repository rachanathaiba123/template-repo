import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { fetchHealth } from "@/lib/api/health";

const server = setupServer(
  http.get("http://localhost.test/api/health", () =>
    HttpResponse.json({ status: "ok", service: "project-template" }),
  ),
);

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

describe("fetchHealth", () => {
  it("parses a valid health response", async () => {
    await expect(fetchHealth(fetch, "http://localhost.test")).resolves.toEqual({
      status: "ok",
      service: "project-template",
    });
  });

  it("rejects contract drift", async () => {
    server.use(
      http.get("http://localhost.test/api/health", () =>
        HttpResponse.json({ status: "degraded", service: "project-template" }),
      ),
    );

    await expect(fetchHealth(fetch, "http://localhost.test")).rejects.toThrow();
  });

  it("rejects non-2xx responses", async () => {
    server.use(
      http.get("http://localhost.test/api/health", () =>
        HttpResponse.json({ error: "down" }, { status: 503 }),
      ),
    );

    await expect(fetchHealth(fetch, "http://localhost.test")).rejects.toThrow(/status 503/);
  });
});
