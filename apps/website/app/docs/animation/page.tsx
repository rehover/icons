import type { Metadata } from "next";
import { CodeBlock } from "@/components/code-block";
import { DocsHeader, Prose } from "@/components/prose";

export const metadata: Metadata = {
  title: "Animation DSL",
  description:
    "How Rehover describes motion: parts, states, gestures, and the IR they compile to.",
};

const SPEC_EXAMPLE = `const paths = definePaths({
  body: path("M6 9a6 6 0 0 1 12 0c0 5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 14 6 9"),
  clapper: path("M10.5 18.5a2 2 0 0 0 3 0"),
});

const animation = defineAnimation(paths, {
  trigger: "hover",
  states: {
    rest: {},
    active: {
      body: swing({ angle: 11, origin: at(12, 3), cycles: 2 }),
      clapper: follow("body", { lag: 80, gain: 1.35 }),
    },
  },
});`;

const IR_EXAMPLE = `{
  "trigger": "hover",
  "states": ["rest", "active"],
  "parts": {
    "body": {
      "origin": { "space": "canvas", "x": 12, "y": 3 },
      "states": {
        "rest":   { "keyframes": { "rotate": 0 }, ... },
        "active": { "keyframes": { "rotate": [0, 11, -6.6, 3.96, -2.376, 0] }, ... }
      }
    }
  }
}`;

const GESTURES = [
  ["swing", "Rotate back and forth, damping to rest. `hold: true` travels to an angle and stays there."],
  ["pulse", "Scale in and out, optionally lifting. The lift envelope is derived from the scale profile."],
  ["shift", "Translate along either axis."],
  ["draw", "Animate stroke drawing via pathLength."],
  ["fade", "Animate opacity."],
  ["follow", "Replay another part's motion, offset in time and optionally scaled."],
  ["keyframes", "Raw animatable properties, for anything the vocabulary does not cover."],
] as const;

export default function AnimationDocsPage() {
  return (
    <>
      <DocsHeader
        title="Animation DSL"
        lead="Motion is written as intent and compiled to data. Nothing hand-writes a Motion variant."
      />

      <Prose>
        <p>
          An icon has <strong>parts</strong> and <strong>states</strong>. Parts come from
          the paths; states are named situations the icon can be in — usually just{" "}
          <code>rest</code> and <code>active</code>. Each state says what each part does
          there.
        </p>
      </Prose>

      <div className="mt-6">
        <CodeBlock code={SPEC_EXAMPLE} filename="Bell" copyLabel="Copy example spec" />
      </div>

      <Prose>
        <h2>Everything is parallel</h2>
        <p>
          There is no implicit ordering anywhere. Two gestures with the same delay start
          together, full stop. Anything that should happen after something else says so
          with an explicit <code>delay</code>, and the <code>sequence()</code> and{" "}
          <code>stagger()</code> helpers compute those delays for you at authoring time.
        </p>
        <p>
          This removes an entire category of ambiguity. A list of steps that looks
          sequential but runs concurrently is the kind of bug that produces a hundred
          subtly wrong icons before anyone notices.
        </p>

        <h2>States, not sequences</h2>
        <p>
          A hover swing, a looping heartbeat, and a folder flap that opens{" "}
          <em>and stays open</em> are three different shapes in time. The third is the one
          a flat list of steps cannot express at all, which is why states exist:{" "}
          <code>hold: true</code> travels to a position and remains there for as long as
          the icon is in that state.
        </p>

        <h2>Triggers are separate</h2>
        <p>
          The trigger is not part of the animation. The same compiled motion can be driven
          by <code>hover</code>, <code>tap</code>, <code>focus</code>, <code>inView</code>,{" "}
          <code>always</code>, or <code>controlled</code> — which is how this site plays
          an icon when you hover its <em>card</em> rather than the glyph, without forking
          anything.
        </p>

        <h2>Pivots</h2>
        <p>
          Getting the pivot wrong is the most common way an animated icon looks subtly
          broken. Named origins like <code>&quot;bottomLeft&quot;</code> are relative to a
          part&apos;s own bounding box, which is what you want for a folder flap hinging at
          its own corner.
        </p>
        <p>
          <code>at(x, y)</code> gives an absolute point on the 24-unit canvas instead, for
          parts that must pivot around something outside themselves. A bell&apos;s clapper
          hangs inside the bell and has to swing around the bell&apos;s mount; pivoting it
          at its own centre would make it rock in place while the shell swung around it.
        </p>

        <h2>The gestures</h2>
        <ul>
          {GESTURES.map(([name, description]) => (
            <li key={name}>
              <code>{name}</code> — {description}
            </li>
          ))}
        </ul>
        <p>
          The vocabulary is open. <code>keyframes()</code> drops straight to the
          underlying properties, so no icon is ever blocked on a gesture that does not
          exist yet.
        </p>

        <h2>What it compiles to</h2>
        <p>
          Specs compile to an intermediate representation that is plain JSON — no
          functions, no closures. That is what lets this site show you an icon&apos;s
          animation without executing it, lets the validator lint motion, and would let a
          CSS or Lottie backend be written as a sibling of the Motion renderer rather than
          a rewrite.
        </p>
      </Prose>

      <div className="mt-6">
        <CodeBlock
          code={IR_EXAMPLE}
          filename="Compiled IR (abridged)"
          copyLabel="Copy example IR"
        />
      </div>

      <Prose>
        <h2>Returning to rest</h2>
        <p>
          You will notice <code>rest</code> is usually empty in a spec but populated in the
          IR. The compiler fills it in with the resting value of every property any other
          state touches. Without that, a bell that swung on hover would stay tilted
          forever — Motion would have nothing to animate back to.
        </p>
      </Prose>
    </>
  );
}
