import { HELP, type HelpTopic } from '../data/help';

/** A little i that unfolds a short explanation in place. */
export function HelpTip({ topic }: { topic: HelpTopic }) {
  const { title, lines } = HELP[topic];
  return (
    <details className="hb-help" key={topic}>
      <summary>
        <span className="hb-help-i" aria-hidden="true">
          i
        </span>
        {title}
      </summary>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  );
}
