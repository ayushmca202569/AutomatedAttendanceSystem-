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
  const height = 280;
  const left = 48;
  const right = 22;
  const top = 22;
  const bottom = 48;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const points = data.map((item, index) => {
    const x =
      data.length === 1
        ? left + chartWidth / 2
        : left + (index / (data.length - 1)) * chartWidth;
    const safePercentage = Math.max(0, Math.min(item.percentage, 100));
    const y = top + ((100 - safePercentage) / 100) * chartHeight;
    return { ...item, x, y };
  });

  const line = points
    .map((point, index) =>
      (index === 0 ? "M" : "L") + " " + point.x + " " + point.y
    )
    .join(" ");

  const area = points.length
    ? line + " L " + points[points.length - 1].x + " " + (top + chartHeight) +
      " L " + points[0].x + " " + (top + chartHeight) + " Z"
    : "";

  const thresholdY = top + ((100 - 75) / 100) * chartHeight;

  if (!data.length) {
    return (
      <div className="flex min-h-[230px] flex-col items-center justify-center rounded-xl bg-slate-50 px-5 text-center">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-500">↗</span>
        <p className="text-sm font-semibold text-slate-600">Your trend is on its way</p>
        <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
          Attendance trend will appear here after attendance is recorded.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={"0 0 " + width + " " + height}
        className="h-auto min-w-[500px] w-full"
        role="img"
        aria-label="Attendance percentage trend graph"
      >
        <defs>
          <linearGradient id="attendanceTrendFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity=".18" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((value) => {
          const y = top + ((100 - value) / 100) * chartHeight;
          return (
            <g key={value}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="#e8edf5"
                strokeDasharray="4 5"
              />
              <text
                x={left - 10}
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
          stroke="#f97316"
          strokeDasharray="6 5"
          strokeWidth="1.5"
        />
        <text
          x={width - right}
          y={thresholdY - 8}
          textAnchor="end"
          fill="#ea580c"
          fontSize="11"
          fontWeight="600"
        >
          Required 75%
        </text>

        <path d={area} fill="url(#attendanceTrendFill)" />
        <path
          d={line}
          fill="none"
          stroke="#6366f1"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="8" fill="#6366f1" opacity=".12" />
            <circle
              cx={point.x}
              cy={point.y}
              r="4.5"
              fill="#ffffff"
              stroke="#6366f1"
              strokeWidth="3"
            />
            <text
              x={point.x}
              y={height - 17}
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
