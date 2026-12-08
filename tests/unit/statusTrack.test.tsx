import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusTrack } from "../../src/components/common/StatusTrack";

describe("StatusTrack", () => {
  it("announces the current stage", () => {
    render(<StatusTrack status="in_progress" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Progress: In progress, step 3 of 5");
  });
  it("shows rejected complaints as a terminal state with guidance", () => {
    render(<StatusTrack status="rejected" />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/Rejected/);
    expect(screen.getByText(/request a review/i)).toBeInTheDocument();
  });
});
