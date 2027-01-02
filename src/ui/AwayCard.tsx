interface AwayCardProps {
  news: readonly string[];
  onClose: () => void;
}

/** What happened at home since last time. */
export function AwayCard({ news, onClose }: AwayCardProps) {
  return (
    <aside className="hb-letter hb-away" role="status" aria-label="While you were away">
      <strong>While you were away</strong>
      <ul>
        {news.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div>
        <span>It is good to have you back.</span>
        <button type="button" className="hb-mini-btn hb-claim-btn" onClick={onClose}>
          Lovely
        </button>
      </div>
    </aside>
  );
}
