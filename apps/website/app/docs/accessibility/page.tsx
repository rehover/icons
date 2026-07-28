import type { Metadata } from "next";
import { CodeBlock } from "@/components/code-block";
import { DocsHeader, Prose } from "@/components/prose";

export const metadata: Metadata = {
  title: "Accessibility",
  description:
    "How Rehover icons behave for screen readers, keyboard users, and people who have asked for reduced motion.",
};

const LABEL_EXAMPLE = `// Decorative — the text beside it already says what it means.
<button>
  <Bell />
  Notifications
</button>

// Labelled — nothing else names this control.
<button>
  <Bell label="Notifications" />
</button>`;

export default function AccessibilityDocsPage() {
  return (
    <>
      <DocsHeader
        title="Accessibility"
        lead="Handled once in the runtime, so every icon inherits it and no author can forget."
      />

      <Prose>
        <h2>Decorative by default</h2>
        <p>
          An icon without a <code>label</code> is <code>aria-hidden</code> and invisible to
          assistive technology. This is the right default: most icons sit beside text that
          already says what they mean, and announcing them again is noise.
        </p>
        <p>
          Passing <code>label</code> makes the icon a labelled image with a real{" "}
          <code>&lt;title&gt;</code> element, which is what you want when the icon is the
          only thing naming a control.
        </p>
      </Prose>

      <div className="mt-6">
        <CodeBlock code={LABEL_EXAMPLE} copyLabel="Copy labelling example" />
      </div>

      <Prose>
        <h2>Reduced motion</h2>
        <p>
          The runtime reads <code>prefers-reduced-motion</code> and adapts every icon
          consistently. Each icon declares which strategy suits it:
        </p>
        <ul>
          <li>
            <code>static</code> — jump straight to the end position. The state still
            changes; nothing travels.
          </li>
          <li>
            <code>opacity</code> — replace the motion with a brief, quiet fade.
          </li>
          <li>
            <code>none</code> — ignore the trigger entirely and stay at rest.
          </li>
        </ul>
        <p>
          Because this lives in the runtime rather than in each icon, it cannot be
          forgotten by whoever adds icon number four hundred.
        </p>

        <h2>Keyboard</h2>
        <p>
          Focus is wired alongside hover on every trigger that has one. A keyboard user
          tabbing to a control sees the same affordance a pointer user gets, without any
          extra work at the call site.
        </p>

        <h2>Server rendering</h2>
        <p>
          Icons render correct static SVG on the server and attach their motion on
          hydration. The shape is right in the first paint, so there is no flash and no
          layout shift — and the icon is still meaningful if JavaScript never arrives.
        </p>

        <h2>Motion that stays cheap</h2>
        <p>
          Animations are restricted to transforms and opacity, which never trigger layout
          or paint. A page with two hundred animated icons stays smooth, which matters for
          people on low-end devices as much as it does for anyone else.
        </p>

        <h2>Focus styling</h2>
        <p>
          The icon does not manage focus itself — it is usually inside a button or link
          that should own that. Style the focusable ancestor and the icon will follow,
          since it paints with <code>currentColor</code>.
        </p>
      </Prose>
    </>
  );
}
