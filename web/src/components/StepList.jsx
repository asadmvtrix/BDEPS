export default function StepList({ steps, current, failed }) {
  const index = steps.findIndex(([key]) => key === current);
  return (
    <ol className="steps">
      {steps.map(([key, label], i) => {
        let state = "todo";
        if (current === "done" || i < index) state = "done";
        else if (i === index) state = failed ? "failed" : "active";
        return (
          <li key={key} className={`step ${state}`}>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
