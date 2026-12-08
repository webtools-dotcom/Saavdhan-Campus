// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { SOURCES } from "@/lib/sources";
import { SourcesFooter } from "./sources-footer";

describe("SourcesFooter", () => {
  it("cites every source over https, opening safely in a new tab", async () => {
    const { container } = render(<SourcesFooter />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(SOURCES.length);
    for (const a of links) {
      expect(a.getAttribute("href")).toMatch(/^https:\/\//);
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(screen.getByText(/15 minutes/)).toBeTruthy();
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});
