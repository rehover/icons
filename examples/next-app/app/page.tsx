import { Bell } from "@/components/rehover/icons/Bell";
import { Heart } from "@/components/rehover/icons/Heart";
import { FolderCard } from "@/components/folder-card";

/**
 * Everything under `components/rehover/` was written by the CLI, not by hand.
 *
 * This page exists so the emitted code is compiled and rendered by a real
 * application build. If an icon stops working in a project that has only
 * `react` and `motion` available, this app stops building.
 */
export default function Home() {
  return (
    <main className="mx-auto max-w-lg px-6 py-20">
      <h1 className="text-2xl font-semibold tracking-tight">Rehover example</h1>
      <p className="mt-2 text-sm opacity-70">
        These icons were installed with <code>npx @rehover/icons add</code> and are
        checked into this repository.
      </p>

      <section className="mt-10">
        <h2 className="text-xs font-medium tracking-wide uppercase opacity-50">
          Icon-only button
        </h2>
        <p className="mt-2 text-sm opacity-70">
          Nothing else names this control, so the icon carries the label.
        </p>
        <button
          type="button"
          className="mt-3 rounded-md border border-border p-2.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
        >
          <Bell label="Notifications" />
        </button>
      </section>

      <section className="mt-10">
        <h2 className="text-xs font-medium tracking-wide uppercase opacity-50">
          Beside text
        </h2>
        <p className="mt-2 text-sm opacity-70">
          The text already says what it means, so the icon stays decorative and
          hidden from screen readers.
        </p>
        <button
          type="button"
          className="mt-3 flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
        >
          <Heart className="text-rose-500" size={18} />
          Add to favourites
        </button>
      </section>

      <section className="mt-10">
        <h2 className="text-xs font-medium tracking-wide uppercase opacity-50">
          Driven by its container
        </h2>
        <p className="mt-2 text-sm opacity-70">
          Hovering anywhere on the card plays the icon, not just the glyph.
        </p>
        <div className="mt-3">
          <FolderCard />
        </div>
      </section>
    </main>
  );
}
