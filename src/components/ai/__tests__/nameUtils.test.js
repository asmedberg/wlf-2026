import { describe, it, expect } from "vitest";
import { formatInput, isValidName } from "../nameUtils";

describe("nameUtils", () => {
  it("formats input: strips non-letters, uppercases, collapses spaces and uses last initial", () => {
    expect(formatInput("jane doe")).toBe("JANE D");
    expect(formatInput("  robert   smith  ")).toBe("ROBERT S");
    expect(formatInput("j@ne d!")).toBe("JNE D");
    expect(formatInput("jane")).toBe("JANE");
    expect(formatInput("jane ")).toBe("JANE "); // preserve trailing space while typing
    expect(formatInput("")).toBe("");
  });

  it("validates correct names", () => {
    expect(isValidName("JANE D")).toBe(true);
    expect(isValidName("ROBERT S")).toBe(true);
  });

  it("invalidates short first names or missing initial", () => {
    expect(isValidName("JO D")).toBe(false); // first name < 3
    expect(isValidName("JANE")).toBe(false); // missing last initial
    // formatInput transforms 'JANE DOE' -> 'JANE D', so that is valid
    expect(isValidName(formatInput("jane doe"))).toBe(true);
  });
});
