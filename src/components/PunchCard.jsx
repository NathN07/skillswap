export default function PunchCard({ memberName, balance }) {
  const safeBalance = Math.max(0, balance);
  const filledCount = Math.min(10, safeBalance);
  const extraCount = Math.max(0, safeBalance - 10);
  const hoursLabel = safeBalance === 1 ? 'hour left' : 'hours left';

  return (
    <div className="punch-card" aria-label={`${memberName} timebank punch card`}>
      <div className="punch-card-top">
        <div>
          <div className="punch-card-member">{memberName}</div>
          <div className="punch-card-subtitle">Member punch card</div>
        </div>
        {extraCount > 0 && (
          <span className="punch-extra-chip" title={`${extraCount} bonus credits above 10`}>
            +{extraCount}
          </span>
        )}
      </div>

      <div className="punch-card-balance">
        <span className="mono">{safeBalance}</span>
        <span className="punch-card-balance-unit">{hoursLabel}</span>
      </div>

      <div className="punch-holes" role="img" aria-label={`${filledCount} of 10 credit holes remaining`}>
        {Array.from({ length: 10 }, (_, idx) => {
          const isFilled = idx < filledCount;
          return (
            <span
              key={idx}
              className={`punch-hole ${isFilled ? 'punch-hole--filled' : 'punch-hole--empty'}`}
              style={isFilled ? { animationDelay: `${idx * 35}ms` } : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}
