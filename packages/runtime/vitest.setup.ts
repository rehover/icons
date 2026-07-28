// Accessibility matchers (`toHaveAccessibleName`, `toHaveClass`) used by the
// render tests. Icons make accessibility promises — decorative by default,
// labelled on request — and those are worth asserting with matchers that check
// the accessibility tree rather than raw attributes.
import "@testing-library/jest-dom/vitest";
