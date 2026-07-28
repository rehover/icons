import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import { CommandLine } from "@/components/copy-button";
import { DocsHeader, Prose } from "@/components/prose";

export const metadata: Metadata = {
  title: "Introduction",
  description: "Set up Rehover in a React or Next.js project and add your first icon.",
};

const LAYOUT = `components/
  rehover/
    runtime/        the animation engine, copied into your project
      index.ts
      compile.ts
      render/
      types/
    icons/
      Bell.tsx      one file per icon
rehover.json        what init decided`;

export default function DocsPage() {
  return (
    <>
      <DocsHeader
        title="Introduction"
        lead="Rehover gives you animated icons as source code rather than as a dependency."
      />

      <Prose>
        <p>
          Most icon libraries hand you a package. Rehover hands you files. You run one
          command, an icon lands in your components directory, and from that moment it is
          ordinary code in your repository — reviewable, editable, and yours.
        </p>

        <h2>Setting up</h2>
        <p>
          Run <code>init</code> once per project. It looks at your layout, asks where
          icons should go, and writes a small config recording what it decided.
        </p>
      </Prose>

      <div className="mt-5 max-w-2xl">
        <CommandLine command="npx @rehover/icons init" />
      </div>

      <Prose>
        <p>
          The important question it asks is how the animation runtime should arrive.{" "}
          <strong>Copying it into your project</strong> is the default: roughly twenty
          small files land alongside your icons, you own them outright, and your icons
          have no Rehover dependency at all. Choosing{" "}
          <strong>install from npm</strong> instead keeps your diff smaller and takes
          runtime updates from the registry.
        </p>
        <p>
          Either way, the only package your icons actually need at runtime is{" "}
          <code>motion</code>, and the CLI installs it if it is missing.
        </p>

        <h2>Adding icons</h2>
      </Prose>

      <div className="mt-5 max-w-2xl">
        <CommandLine command="npx @rehover/icons add bell heart folder" />
      </div>

      <Prose>
        <p>
          Each icon is written as a single self-contained file. Open one and you will find
          the paths and the animation spec inline — the same source this project maintains,
          flattened into something you can read top to bottom.
        </p>

        <h2>What you end up with</h2>
      </Prose>

      <div className="mt-5">
        <CodeBlock code={LAYOUT} filename="Project layout" copyLabel="Copy layout" />
      </div>

      <Prose>
        <h2>Editing an icon</h2>
        <p>
          Change whatever you like. Every generated file carries a short header recording
          the hash of the content as delivered, so the CLI can tell an untouched file from
          one you have worked on. Untouched files can be updated in place; edited ones are
          left alone unless you explicitly ask otherwise.
        </p>
        <p>
          That check is what makes owning the source safe rather than a promise. Run{" "}
          <code>npx @rehover/icons validate</code> at any point to see which icons are
          still stock and which have become yours.
        </p>

        <h2>Where to go next</h2>
        <ul>
          <li>
            <Link href="/docs/cli">CLI reference</Link> — every command and flag.
          </li>
          <li>
            <Link href="/docs/animation">Animation DSL</Link> — how motion is described,
            and how to retune it.
          </li>
          <li>
            <Link href="/docs/accessibility">Accessibility</Link> — labels, reduced
            motion, and keyboard behaviour.
          </li>
          <li>
            <Link href="/icons">Browse the icons</Link> — see what is available.
          </li>
        </ul>
      </Prose>
    </>
  );
}
