// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@treasuryguard/ui";
import { afterEach, expect, it, vi } from "vitest";

afterEach(cleanup);

it("activates the primary action through the keyboard", async () => {
  const onClick = vi.fn();
  const user = userEvent.setup();
  render(<Button onClick={onClick}>Prepare proposal</Button>);
  const button = screen.getByRole("button", { name: "Prepare proposal" });
  expect(button).toBeEnabled();
  await user.tab();
  expect(button).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(onClick).toHaveBeenCalledOnce();
});
