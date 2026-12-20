import { it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { ClaimBar } from "./claim-bar";
import type { Bar } from "./claim-bar-state";

const noop = () => {};
const router = { refresh: noop, push: noop, replace: noop, back: noop, forward: noop, prefetch: noop, bfcacheId: "" };
const render = (bar: Bar, status: string, toGo: string | null, pill?: boolean) => renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router },
  createElement(ClaimBar, { bar, status, toGo, pill, pending: false, count: 1, onCount: noop, onClaim: noop, signInHref: "/login", onStep: noop, onLast: noop, onSent: noop, resultHref: "/b/x/result" })));

it("0 to go: the sentence and the count stay, the Open pill goes", () => {
  const h = render({ kind: "message", text: "Every line is taken. Waiting on payments." }, "open", "0 to go", false);
  expect(h).toContain("Every line is taken. Waiting on payments.");
  expect(h).toMatch(/data-testid="to-go"[^>]*>0 to go</);
  expect(h).not.toContain(">Open<");
});
it("shows the pill when pill is not passed", () => {
  expect(render({ kind: "owe", summary: "You owe $10 to @jim" }, "open", "12 to go")).toContain(">Open<");
});
