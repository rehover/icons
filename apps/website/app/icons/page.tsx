import type { Metadata } from "next";
import { IconBrowser } from "@/components/icon-browser";
import { getAllIcons } from "@/lib/registry";

export const metadata: Metadata = {
  title: "Icons",
  description:
    "Browse every Rehover icon. Search by name, tag, or alias, and preview the motion before you install.",
};

/**
 * The icon browser.
 *
 * A Server Component that fetches at build time and hands the set to one client
 * island for filtering. Only the icons themselves cross the boundary — the
 * emitted source, the file hashes, and the rest of each registry document stay
 * on the server, since the grid has no use for them.
 *
 * That split is what keeps this page honest as the library grows: adding
 * pagination or virtualisation later changes what gets passed here, not how any
 * of it works.
 */
export default async function IconsPage() {
  const icons = await getAllIcons();

  const forBrowser = icons.map((icon) => ({
    ...icon,
    // The grid renders previews and links; it never shows source.
    files: [],
  }));

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Icons</h1>
        <p className="mt-3 leading-relaxed text-muted">
          Hover any icon to see how it moves. Open one for its source, its props, and
          the animation it compiles to.
        </p>
      </header>

      <div className="mt-10">
        <IconBrowser icons={forBrowser} />
      </div>
    </div>
  );
}
