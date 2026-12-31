import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

it("compares saved decisions and opens the matching change", async () => {
  vi.stubGlobal("scrollTo", vi.fn());
  const user = userEvent.setup();
  render(<App />);
  expect(screen.getByText("KEEP")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Equal columns" }));
  expect(screen.getByText("REUSE")).toBeTruthy();
  await user.click(screen.getByRole("link", { name: /Inspect all six/ }));
  expect(await screen.findByText("REUSE · demo:Grid")).toBeTruthy();
  expect(screen.getByText("Options.tsx:2")).toBeTruthy();
});

it("opens the asymmetric sample directly", () => {
  history.replaceState(null, "", "/#review/CustomTracks.tsx");
  render(<App />);
  expect(screen.getByText("KEEP · demo:Grid")).toBeTruthy();
});
