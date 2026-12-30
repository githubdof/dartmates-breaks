import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useFx } from "./use-fx";

// A lazy chunk that never arrives (Review Focus 5): the first fetch of the layer fails, the second succeeds.
const net = vi.hoisted(() => ({ down: true, asks: 0 }));
vi.mock("./fx-layer", () => { net.asks++; if (net.down) throw new Error("offline"); return { unmount: () => {} }; });

describe("the fx layer's loader", () => {
  it("swallows a failed fetch, hands back null, and tries again on the next ask", async () => {
    let fx: ReturnType<typeof useFx> | undefined;
    renderToStaticMarkup(createElement(() => { fx = useFx(); return null; }));
    if (!fx) throw new Error("the hook did not render");
    expect(fx.now()).toBeNull(); // nothing is fetched by rendering
    expect(net.asks).toBe(0);
    await expect(fx.ready()).resolves.toBeNull(); // never rejects: no moment waits on it or throws from it
    expect(fx.now()).toBeNull();
    net.down = false;
    const layer = await fx.ready();
    expect(layer).not.toBeNull();
    expect(fx.now()).toBe(layer);
    expect(await fx.ready()).toBe(layer); // and once it has arrived it is fetched no more
    expect(net.asks).toBe(2);
  });
});
