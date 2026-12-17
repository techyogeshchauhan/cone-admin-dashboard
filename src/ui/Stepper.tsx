import { Check } from "lucide-react";

// Where a multi-step task stands: finished steps are ticked, the current
// one is marked for assistive technology.
export default function Stepper({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <ol className="stepper" aria-label="Progress">
      {steps.map((step, index) => {
        const state =
          index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li
            key={step}
            className={`step step-${state}`}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className="step-marker" aria-hidden="true">
              {state === "done" ? (
                <Check size={12} strokeWidth={3} />
              ) : (
                index + 1
              )}
            </span>
            <span className="step-label">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
