import { afterEach, beforeAll, expect, it } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OrderEditor, cost } from "./OrderEditor";
import { Stepper } from "@ui-guardian/demo-ui";
afterEach(cleanup);
// jsdom lacks native top-layer dialog behavior. Real Escape/focus tested in Chromium.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
const click = (name: string) => screen.getByRole("button", { name });
it("prices extras and size per unit in cents", () => {
  expect(
    cost({
      id: 0,
      quantity: 3,
      size: "Large",
      extras: ["Espresso shot", "Vanilla"],
    }),
  ).toBe(2550);
});
it("keeps the draft private until save and discards on cancel", async () => {
  const user = userEvent.setup();
  render(<OrderEditor />);
  await user.click(click("Edit Maple oat latte"));
  await user.click(screen.getByLabelText("Large"));
  await user.click(click("Increase Quantity"));
  expect(screen.getByText("$23.25")).toBeTruthy();
  await user.click(click("Cancel"));
  expect(screen.getByText("$25.50")).toBeTruthy();
  await user.click(click("Edit Maple oat latte"));
  expect((screen.getByLabelText("Regular") as HTMLInputElement).checked).toBe(
    true,
  );
  await user.click(screen.getByLabelText("Vanilla"));
  await user.click(click("Save changes"));
  expect(screen.getByText("$24.00")).toBeTruthy();
});
it("removes only after confirmation and restores initial data", async () => {
  const user = userEvent.setup();
  render(<OrderEditor />);
  await user.click(click("Remove Lemon loaf"));
  await user.click(within(screen.getByRole("dialog")).getByText("Remove"));
  expect(screen.getByText("$21.75")).toBeTruthy();
  await user.click(click("Reset"));
  expect(screen.getByText("$25.50")).toBeTruthy();
});
it("enforces the integer stepper boundary", () => {
  const { rerender } = render(
    <Stepper value={1} max={2} onChange={() => {}} />,
  );
  expect(click("Decrease Quantity").hasAttribute("disabled")).toBe(true);
  rerender(<Stepper value={2} max={2} onChange={() => {}} />);
  expect(click("Increase Quantity").hasAttribute("disabled")).toBe(true);
  expect(() => render(<Stepper value={1.5} onChange={() => {}} />)).toThrow(
    RangeError,
  );
});
