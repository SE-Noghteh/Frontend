import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import "./internship.css";

export function InternshipSectionTabs<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  const indicatorId = useId();
  const reducedMotion = useReducedMotion();

  return (
    <nav className="it-section-tabs" aria-label={label}>
      {options.map(([key, title]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {value === key && (
            <motion.span
              aria-hidden="true"
              className="it-section-tab-indicator"
              layoutId={reducedMotion ? undefined : indicatorId}
              transition={{ layout: { duration: 0.38, ease: [0.25, 0.8, 0.25, 1] } }}
            />
          )}
          <span className="it-section-tab-label">{title}</span>
        </button>
      ))}
    </nav>
  );
}
