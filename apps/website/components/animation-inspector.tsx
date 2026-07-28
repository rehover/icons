import type { AnimationIr } from "@rehover/schema";
import { describeEase } from "@/lib/animation";

/**
 * What an icon's animation actually compiles to.
 *
 * This exists because the compiled IR is plain data. Nothing here renders or
 * executes an animation — it reads the same JSON the runtime reads, which is
 * why an inspector was a page rather than a project.
 *
 * Useful for two people: someone deciding whether an icon is too loud for their
 * interface, and someone about to retune one and wondering what the numbers
 * currently are.
 */
export function AnimationInspector({ animation }: { animation: AnimationIr }) {
  const states = animation.states;

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-4">
        <Fact label="Trigger" value={animation.trigger} />
        <Fact label="States" value={states.join(", ")} />
        <Fact label="Parts" value={String(Object.keys(animation.parts).length)} />
        <Fact label="Reduced motion" value={animation.reducedMotion} />
      </dl>

      <div className="overflow-x-auto rounded-card border border-line">
        <table className="w-full min-w-3xl text-left text-sm">
          <thead className="border-b border-line bg-surface/60">
            <tr>
              <Th>Part</Th>
              <Th>State</Th>
              <Th>Animates</Th>
              <Th>Timing</Th>
              <Th>Easing</Th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(animation.parts).flatMap(([partId, part]) =>
              Object.entries(part.states).map(([stateName, state]) => (
                <tr key={`${partId}-${stateName}`} className="border-b border-line/60 last:border-0">
                  <Td>
                    <span className="font-mono text-xs">{partId}</span>
                  </Td>
                  <Td>
                    <span className="font-mono text-xs text-muted">{stateName}</span>
                  </Td>
                  <Td>
                    <span className="font-mono text-xs text-muted">
                      {Object.keys(state.keyframes).join(", ") || "—"}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-xs tabular-nums text-muted">
                      {state.transition.ease.type === "spring"
                        ? "settles"
                        : `${state.transition.duration}ms`}
                      {state.transition.delay > 0 && ` · +${state.transition.delay}ms`}
                      {state.transition.repeat === -1 && " · loops"}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-xs text-muted">
                      {describeEase(state.transition.ease)}
                    </span>
                  </Td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>

      <p className="text-sm leading-relaxed text-muted">
        Pivots are listed per part because they are the detail most worth checking:{" "}
        {Object.entries(animation.parts)
          .map(
            ([partId, part]) =>
              `${partId} turns about ${
                part.origin.space === "canvas"
                  ? `(${part.origin.x}, ${part.origin.y}) on the canvas`
                  : `${part.origin.x * 100}% ${part.origin.y * 100}% of its own box`
              }`,
          )
          .join("; ")}
        .
      </p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-canvas p-4">
      <dt className="text-xs tracking-wide text-faint uppercase">{label}</dt>
      <dd className="mt-1 font-mono text-sm break-words">{value}</dd>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th scope="col" className="px-4 py-2.5 text-xs font-medium tracking-wide text-faint uppercase">
      {children}
    </th>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-2.5">{children}</td>;
}
