import { expect, test } from "@playwright/test";

/**
 * These check the things unit tests structurally cannot: that the real
 * production build serves working pages, that icons survive the trip through
 * server rendering into a browser, and that the interactive parts respond.
 */

test.describe("landing page", () => {
  test("states what the project is", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Icons that move");
    await expect(page.getByText("npx @rehover/icons add bell").first()).toBeVisible();
  });

  test("renders real icons, not images", async ({ page }) => {
    await page.goto("/");

    // The hero claims these are live components. If they were ever replaced
    // with a screenshot, this fails.
    const bellPath = page.locator('path[d^="M6 9a6 6 0 0 1 12 0"]').first();
    await expect(bellPath).toBeAttached();
    await expect(bellPath).toHaveCSS("transform-box", "view-box");
  });

  test("icons are in the HTML before JavaScript runs", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    await page.goto("/");

    // Server-rendered SVG is what keeps a page using icons from shifting or
    // flashing on load.
    await expect(page.locator("svg").first()).toBeAttached();
    await context.close();
  });
});

test.describe("icon browser", () => {
  test("lists every icon and filters by search", async ({ page }) => {
    await page.goto("/icons");

    const search = page.getByRole("searchbox", { name: "Search icons" });
    await expect(search).toBeVisible();

    const grid = page.getByRole("listitem");
    const total = await grid.count();
    expect(total).toBeGreaterThan(0);

    await search.fill("heart");
    await expect(page.getByRole("status")).toContainText("of");
    await expect(page.getByRole("link", { name: /heart/i })).toBeVisible();
  });

  test("finds an icon by its alias", async ({ page }) => {
    await page.goto("/icons");

    // Aliases are generated into the search index precisely so people can find
    // an icon by the name they have in their head.
    await page.getByRole("searchbox", { name: "Search icons" }).fill("notification");

    await expect(page.getByRole("link", { name: /bell/i })).toBeVisible();
  });

  test("offers a way out when nothing matches", async ({ page }) => {
    await page.goto("/icons");

    await page.getByRole("searchbox", { name: "Search icons" }).fill("zzzzzz");

    await expect(page.getByText("Nothing matches that")).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByText("Nothing matches that")).toBeHidden();
  });

  test("navigates to an icon page", async ({ page }) => {
    await page.goto("/icons");

    await page.getByRole("link", { name: /bell/i }).first().click();

    await expect(page).toHaveURL(/\/icons\/bell$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bell");
  });
});

test.describe("icon page", () => {
  test("shows install command, source, and animation detail", async ({ page }) => {
    await page.goto("/icons/bell");

    await expect(page.getByText("npx @rehover/icons add bell")).toBeVisible();
    await expect(page.getByText("const animation = defineAnimation")).toBeVisible();

    // The inspector reads the compiled IR. Its presence is the visible proof
    // that the IR is plain data rather than executable code.
    await expect(page.getByRole("cell", { name: "clapper" }).first()).toBeVisible();
  });

  test("replays the preview on demand", async ({ page }) => {
    await page.goto("/icons/bell");

    await page.getByRole("button", { name: "Replay" }).click();
    await expect(page.getByRole("img", { name: "Bell preview" })).toBeVisible();
  });

  test("changes preview size", async ({ page }) => {
    await page.goto("/icons/bell");

    await page.getByRole("group", { name: "Preview size" }).getByText("24").click();

    await expect(page.getByRole("img", { name: "Bell preview" })).toHaveAttribute(
      "width",
      "24",
    );
  });
});

test.describe("chrome", () => {
  test("theme toggle switches and persists", async ({ page }) => {
    await page.goto("/");

    const toggle = page.getByRole("button", { name: /Switch to (light|dark) theme/ });
    await toggle.click();

    const chosen = await page.locator("html").getAttribute("data-theme");
    expect(chosen === "dark" || chosen === "light").toBe(true);

    // The inline script must reapply it before paint on the next load.
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", chosen ?? "");
  });

  test("skip link is reachable by keyboard", async ({ page }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");

    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });

  test("docs pages are reachable", async ({ page }) => {
    for (const path of ["/docs", "/docs/cli", "/docs/animation", "/docs/accessibility"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });
});
