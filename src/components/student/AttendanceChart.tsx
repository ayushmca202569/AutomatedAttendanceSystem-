
import { useId } from "react";

type TrendPoint = {
  label: string;
  percentage: number;
};

export default function AttendanceChart({
  data,
}: {
  data: TrendPoint[];
}) {
  const gradientId = `attendance-gradient-${useId().replace(/:/g, "")}`;

  const width = 700;
  const height = 250;
  const left = 48;
  const right = 22;
  const top = 30;
  const bottom = 38;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const safeData = data.map((item) => ({
    ...item,
    percentage: Math.min(100, Math.max(0, item.percentage)),
  }));

  const points = safeData.map((item, index) => {
    const x =
      safeData.length === 1
        ? left + chartWidth / 2
        : left + (index / (safeData.length - 1)) * chartWidth;

    const y =
      top + ((100 - item.percentage) / 100) * chartHeight;

    return { ...item, x, y };
  });

  const line = points
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const area =
    points.length > 0
      ? `${line} L ${points[points.length - 1].x} ${top + chartHeight} L ${points[0].x} ${top + chartHeight} Z`
      : "";

  const thresholdY = top + (25 / 100) * chartHeight;

  if (!data.length) {
    return (
      <div
        style={{
          minHeight: 220,
          display: "grid",
          placeItems: "center",
          color: "#8491b5",
          fontSize: 12,
          textAlign: "center",
          border: "1px dashed rgba(139,150,220,.2)",
          borderRadius: 12,
          background: "rgba(8,13,30,.35)",
          padding: 20,
        }}
      >
        Attendance trend will appear after attendance is recorded.
      </div>
    );
  }

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Attendance percentage trend"
        style={{
          display: "block",
          width: "100%",
          minWidth: 360,
          overflow: "visible",
        }}
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="0%" stopColor="#795cff" stopOpacity=".32" />
            <stop offset="100%" stopColor="#795cff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Grid */}
        {[0, 25, 50, 75, 100].map((value) => {
          const y = top + ((100 - value) / 100) * chartHeight;

          return (
            <g key={value}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="#34405e"
                strokeDasharray="4 5"
                opacity=".55"
              />

              <text
                x={left - 11}
                y={y + 4}
                textAnchor="end"
                fill="#a5b0d0"
                fontSize="12"
              >
                {value}%
              </text>
            </g>
          );
        })}

        {/* 75% threshold */}
        <line
          x1={left}
          x2={width - right}
          y1={thresholdY}
          y2={thresholdY}
          stroke="#f04e75"
          strokeWidth="1.6"
          strokeDasharray="7 5"
        />

        <rect
          x={width - right - 110}
          y={thresholdY - 27}
          width="108"
          height="21"
          rx="10"
          fill="#482039"
        />

        <text
          x={width - right - 56}
          y={thresholdY - 13}
          textAnchor="middle"
          fill="#ff7294"
          fontSize="11"
          fontWeight="700"
        >
          Required 75%
        </text>

        {/* Gradient area */}
        <path d={area} fill={`url(#${gradientId})`} />

        {/* Trend line */}
        <path
          d={line}
          fill="none"
          stroke="#8068ff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((point, index) => (
          <g key={`${point.label}-${index}`}>
            <circle
              cx={point.x}
              cy={point.y}
              r="10"
              fill="#8068ff"
              opacity=".15"
            />

            <circle
              cx={point.x}
              cy={point.y}
              r="5.5"
              fill="#8c7aff"
              stroke="#c0b6ff"
              strokeWidth="1.5"
            />

            <text
              x={point.x}
              y={point.y - 17}
              textAnchor="middle"
              fill="#f1efff"
              fontSize="12"
              fontWeight="700"
            >
              {point.percentage.toFixed(0)}%
            </text>

            <text
              x={point.x}
              y={height - 12}
              textAnchor="middle"
              fill="#a5b0d0"
              fontSize="11"
            >
              {point.label}
            </text>

            <title>
              {point.label}: {point.percentage.toFixed(1)}%
            </title>
          </g>
        ))}
      </svg>
    </div>
  );
}
