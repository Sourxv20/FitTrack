import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from "recharts";
import { ChartWrapper, chartAxisProps, chartGridProps, chartTooltipStyle } from "../../components/ui";
export default function PaceChart({
  chartData,
  distUnit,
}: {
  chartData: { split: string; paceMin: number }[];
  distUnit: string;
}) {
  return (
    <ChartWrapper title="Pace Curve" subtitle={`Minutes per ${distUnit}`}>
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <CartesianGrid {...chartGridProps} />
            <XAxis dataKey="split" {...chartAxisProps} />
            <YAxis {...chartAxisProps} reversed />
            <RechartsTooltip contentStyle={chartTooltipStyle} />
            <Area
              type="monotone"
              dataKey="paceMin"
              name={`min/${distUnit}`}
              stroke="var(--run)"
              fill="var(--run)"
              fillOpacity={0.18}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartWrapper>
  );
}
