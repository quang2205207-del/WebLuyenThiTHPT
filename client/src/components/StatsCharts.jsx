// Biểu đồ vẽ bằng SVG thuần (không cần cài thêm thư viện), tự đổi màu theo chế độ Sáng / Cú đêm.
const W = 640;
const H = 280;
const PAD = { top: 16, right: 18, bottom: 34, left: 36 };
const GRID = [0, 2, 4, 6, 8, 10];

const plotW = W - PAD.left - PAD.right;
const plotH = H - PAD.top - PAD.bottom;
const yOf = (v) => PAD.top + plotH - (Math.min(Math.max(v, 0), 10) / 10) * plotH;

function Grid() {
  return (
    <>
      {GRID.map((g) => (
        <g key={g}>
          <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={yOf(g)} y2={yOf(g)} />
          <text className="chart-text" x={PAD.left - 8} y={yOf(g) + 4} textAnchor="end">{g}</text>
        </g>
      ))}
    </>
  );
}

// data: [{ label, value, title }]  (value thang 10)
export function LineChart({ data }) {
  if (!data.length) return null;
  const step = data.length > 1 ? plotW / (data.length - 1) : 0;
  const x = (i) => (data.length > 1 ? PAD.left + i * step : PAD.left + plotW / 2);
  const points = data.map((d, i) => `${x(i)},${yOf(d.value)}`).join(' ');

  return (
    <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Biểu đồ điểm các lần làm gần nhất">
      <Grid />
      {data.length > 1 && <polyline className="chart-line" points={points} />}
      {data.map((d, i) => (
        <g key={i}>
          <circle className="chart-dot" cx={x(i)} cy={yOf(d.value)} r="4.5">
            <title>{`${d.title || d.label}: ${d.value} điểm`}</title>
          </circle>
          <text className="chart-text" x={x(i)} y={H - 12} textAnchor="middle">{d.label}</text>
        </g>
      ))}
    </svg>
  );
}

// data: [{ label, avg, best }]
export function BarChart({ data }) {
  if (!data.length) return null;
  const band = plotW / data.length;
  const barW = Math.min(26, band / 3);

  return (
    <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Biểu đồ điểm theo môn học">
      <Grid />
      {data.map((d, i) => {
        const cx = PAD.left + band * i + band / 2;
        return (
          <g key={i}>
            <rect className="chart-bar-avg" x={cx - barW - 2} y={yOf(d.avg)} width={barW} height={yOf(0) - yOf(d.avg)} rx="3">
              <title>{`${d.label} — điểm TB: ${d.avg}`}</title>
            </rect>
            <rect className="chart-bar-best" x={cx + 2} y={yOf(d.best)} width={barW} height={yOf(0) - yOf(d.best)} rx="3">
              <title>{`${d.label} — cao nhất: ${d.best}`}</title>
            </rect>
            <text className="chart-text" x={cx} y={H - 12} textAnchor="middle">
              {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// Phổ điểm: data = [{ label, count }]
export function HistogramChart({ data }) {
  if (!data.length) return null;
  const max = Math.max(1, ...data.map((d) => d.count));
  const top = Math.max(4, Math.ceil(max / 4) * 4);
  const y = (c) => PAD.top + plotH - (c / top) * plotH;
  const band = plotW / data.length;
  const barW = Math.min(52, band * 0.6);
  const ticks = [0, 1, 2, 3, 4].map((k) => (top * k) / 4);

  return (
    <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Phổ điểm của đề thi">
      {ticks.map((t) => (
        <g key={t}>
          <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
          <text className="chart-text" x={PAD.left - 8} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = PAD.left + band * i + band / 2;
        return (
          <g key={d.label}>
            <rect className="chart-bar-avg" x={cx - barW / 2} y={y(d.count)} width={barW} height={y(0) - y(d.count)} rx="3">
              <title>{`${d.label} điểm: ${d.count} lượt`}</title>
            </rect>
            {d.count > 0 && (
              <text className="chart-text chart-value" x={cx} y={y(d.count) - 6} textAnchor="middle">{d.count}</text>
            )}
            <text className="chart-text" x={cx} y={H - 12} textAnchor="middle">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
