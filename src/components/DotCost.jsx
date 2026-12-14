export default function DotCost({ cost }) {
  const count = Math.max(0, Number(cost) || 0);

  return (
    <span className="dot-cost" aria-label={`${count} credits`}>
      <span className="dot-cost-dots" aria-hidden="true">
        {Array.from({ length: count }, (_, idx) => (
          <span key={idx} className="dot-cost-dot" />
        ))}
      </span>
      <span className="dot-cost-num">{count}</span>
    </span>
  );
}
