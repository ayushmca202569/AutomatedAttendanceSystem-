
type TrendPoint = {
  label: string;
  percentage: number;
};

export default function AttendanceChart({
  data,
}: {
  data: TrendPoint[];
}) {
  const width = 720;
  const height = 260;
  const left = 42;
  const right = 18;
  const top = 18;
  const bottom = 42;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const points = data.map((item, index) => {
    const x =
      data.length === 1
        ? left + chartWidth / 2
        : left + (index / (data.length - 1)) * chartWidth;

    const y = top + ((100 - item.percentage) / 100) * chartHeight;

    return { ...item, x, y };
  });

  const line = points
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const thresholdY = top + ((100 - 75) / 100) * chartHeight;

  if (!data.length) {
    return (
      <p className="py-10 text-center text-slate-400">
        Attendance trend will appear after attendance is recorded.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto min-w-[520px] w-full"
        role="img"
        aria-label="Attendance percentage trend graph"
      >
        {[0, 25, 50, 75, 100].map((value) => {
          const y = top + ((100 - value) / 100) * chartHeight;

          return (
            <g key={value}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="#334155"
                strokeDasharray="4 4"
              />
              <text
                x={left - 8}
                y={y + 4}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="11"
              >
                {value}%
              </text>
            </g>
          );
        })}

        <line
          x1={left}
          x2={width - right}
          y1={thresholdY}
          y2={thresholdY}
          stroke="#ef4444"
          strokeDasharray="6 4"
        />

        <text
          x={width - right}
          y={thresholdY - 7}
          textAnchor="end"
          fill="#f87171"
          fontSize="11"
        >
          Required 75%
        </text>

        <path
          d={line}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point) => (
          <g key={point.label}>
            <circle
              cx={point.x}
              cy={point.y}
              r="5"
              fill="#38bdf8"
            />
            <text
              x={point.x}
              y={height - 15}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="11"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
