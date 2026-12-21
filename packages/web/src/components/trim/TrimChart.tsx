import { deferCall } from "just-defer-call";
import type { ReactElement } from "react";
import {
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CHART_PALETTE } from "../../charts/chart-palette";
import { formatDuration } from "../../fit/format-metrics";
import { useSeriesVisibility } from "../../hooks/use-series-visibility";
import { useTheme } from "../../hooks/use-theme";
import { useT } from "../../hooks/use-translation";
import type { TrimPoint } from "../../types/trim-point";
import { ChartTooltip } from "../charts/ui/ChartTooltip";

const metrics = ["grade", "power", "speed"] as const;

export function TrimChart({
  points,
  duration,
  from,
  to,
}: {
  points: TrimPoint[];
  duration: number;
  from: number;
  to: number;
}): ReactElement {
  const { t } = useT();
  const { mode } = useTheme();
  const palette = CHART_PALETTE[mode];
  const { visible, toggle } = useSeriesVisibility({
    grade: true,
    power: true,
    speed: true,
  });
  const names = {
    grade: t.dashboard.trim.grade,
    power: t.charts.titles.power,
    speed: t.charts.titles.speed,
  };
  const units = {
    grade: "%",
    power: t.common.units.w,
    speed: t.common.units.kmh,
  };
  const colors = {
    grade: palette.power,
    power: palette.enhanced,
    speed: palette.speed,
  };
  const available = metrics.filter((key) =>
    points.some((point) => point[key] != null),
  );
  const axis = available.find((key) => visible[key]) ?? available[0];

  if (!available.length) {
    return <p>{t.dashboard.trim.noData}</p>;
  }
  return (
    <figure aria-label={t.dashboard.trim.profile}>
      <ResponsiveContainer width="100%" height={170}>
        <LineChart
          data={points}
          margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
        >
          <XAxis
            type="number"
            dataKey="t"
            domain={[0, duration]}
            tickFormatter={formatDuration}
            minTickGap={24}
            tick={{ fontSize: 11, fill: palette.axis }}
          />
          {available.map((key) => (
            <YAxis
              key={key}
              yAxisId={key}
              hide={key !== axis}
              width={60}
              unit={` ${units[key]}`}
              tick={{ fill: colors[key], fontSize: 11 }}
            />
          ))}
          <ReferenceArea
            yAxisId={axis}
            x1={0}
            x2={from}
            fill={palette.axis}
            fillOpacity={0.25}
          />
          <ReferenceArea
            yAxisId={axis}
            x1={to}
            x2={duration}
            fill={palette.axis}
            fillOpacity={0.25}
          />
          {available.map((key) => (
            <Line
              key={key}
              dataKey={key}
              yAxisId={key}
              name={names[key]}
              stroke={colors[key]}
              strokeWidth={1.6}
              hide={!visible[key]}
              dot={false}
              isAnimationActive={false}
            />
          ))}
          <Tooltip
            content={(props) => <ChartTooltip {...props} units={units} />}
          />
        </LineChart>
      </ResponsiveContainer>
      <figcaption className="trim-legend">
        {available.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={visible[key]}
            onClick={deferCall(toggle, key)}
          >
            <span aria-hidden="true" style={{ backgroundColor: colors[key] }} />
            {names[key]} ({units[key]})
          </button>
        ))}
      </figcaption>
    </figure>
  );
}
