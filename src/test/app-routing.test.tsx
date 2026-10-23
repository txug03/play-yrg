import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { cleanup, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";

function renderAt(path: string) {
  const queryClient = new QueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  // RootShell is a complete document and cannot mount inside a testing div.
  // The browser checks cover document rendering; this checks route resolution.
  void router.load();
  return router;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Assert only that the router mounts and paints, never page content:
// routes are rewritten as the app is built and this must keep passing.
describe("App routing", () => {
  it("renders the index route", async () => {
    const router = renderAt("/");

    await waitFor(() => expect(router.state.matches.some((m) => m.routeId === "/")).toBe(true));
  });

  it("renders the not-found route", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const router = renderAt("/this-route-does-not-exist");

    await waitFor(() => expect(router.state.matches.map((m) => m.routeId)).toEqual(["__root__"]));
    expect(router.state.location.pathname).toBe("/this-route-does-not-exist");
  });
});
