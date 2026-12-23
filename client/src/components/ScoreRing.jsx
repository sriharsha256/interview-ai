export default function ScoreRing({ score, size = 140 }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference;
  const color = score >= 70 ? '#16a34a' : score >= 40 ? '#d97706' : '#dc2626';

  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 128 128" width={size} height={size} role="img" aria-label={`Match score ${score} out of 100`}>
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="12" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          transform="rotate(-90 64 64)"
        />
      </svg>
      <div className="score-ring-text">
        <strong>{score}</strong>
        <span>/ 100</span>
      </div>
    </div>
  );
}
