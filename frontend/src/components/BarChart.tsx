import { scaleBars, shortDayLabel } from "../services/analytics";
import "./BarChart.css";

interface BarChartProps {
  title: string;
  data: { date: string; count: number }[];
}

const HEIGHT = 120;

export default function BarChart({ title, data }: BarChartProps) {
  const heights = scaleBars(data.map(row => row.count), HEIGHT);
  const step = Math.max(1, Math.ceil(data.length / 8));
  return (
    <div className="bar-chart">
      <div className="bar-chart-plot" role="img" aria-label={`${title}: ${data.length} days`}>
        {data.map((row, index) => (
          <div key={row.date} className="bar-chart-col" title={`${row.date}: ${row.count}`}>
            <span className="bar-chart-value">{row.count > 0 ? row.count : ""}</span>
            <div className="bar-chart-bar" style={{ height: heights[index] }} />
            <span className="bar-chart-label">{index % step === 0 ? shortDayLabel(row.date) : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
