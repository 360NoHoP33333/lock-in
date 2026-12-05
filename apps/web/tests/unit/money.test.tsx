import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Money } from "@/components/primitives/money";
import { amount } from "@/lib/money";

describe("<Money />", () => {
  it("groups INR in lakhs and crores", () => {
    render(<Money value={amount("1245600")} currency="INR" />);
    expect(screen.getByText("₹12,45,600.00")).toBeDefined();
  });

  it("compacts to lakh notation", () => {
    render(<Money value={amount("1245600")} currency="INR" style="compact" />);
    expect(screen.getByText("₹12.46L")).toBeDefined();
  });

  it("uses tabular figures so columns of numbers do not jitter", () => {
    const { container } = render(<Money value={amount("12.5")} currency="USD" />);
    expect(container.querySelector(".tabular")).not.toBeNull();
  });

  it("exposes the exact value on hover, because the pretty one is rounded", () => {
    const { container } = render(<Money value={amount("12.123456")} currency="USD" decimals={0} />);
    const node = container.querySelector("[title]");
    expect(node?.getAttribute("title")).toBe("$12.123456");
    expect(node?.textContent).toBe("$12");
  });

  it("marks an increase with a sign only when asked", () => {
    const { container, rerender } = render(<Money value={amount("42.5")} currency="USD" />);
    expect(container.textContent).toBe("$42.50");
    rerender(<Money value={amount("42.5")} currency="USD" signed />);
    expect(container.textContent).toBe("+$42.50");
  });
});
