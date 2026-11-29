// Lịch hoạt động kiểu GitHub: mỗi ô là một ngày, càng nhiều lượt làm càng đậm.
const CELL = 14;
const GAP = 3;

const addDays = (key, amount) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
};
// Thứ Hai = 0 … Chủ nhật = 6
const weekday = (key) => (new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7;
const level = (attempts) => (attempts >= 3 ? 3 : attempts);

export default function ActivityHeatmap({ days, today, windowDays }) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const startKey = addDays(today, -(windowDays - 1));
  const offset = weekday(startKey);
  const columns = Math.ceil((offset + windowDays) / 7);
  const alignedStart = addDays(startKey, -offset);

  const cells = [];
  for (let col = 0; col < columns; col += 1) {
    for (let row = 0; row < 7; row += 1) {
      const key = addDays(alignedStart, col * 7 + row);
      if (key < startKey || key > today) continue;
      const info = byDate.get(key);
      const attempts = info ? info.attempts : 0;
      cells.push(
        <rect
          key={key}
          className={`heat-cell heat-${level(attempts)}`}
          x={col * (CELL + GAP)}
          y={row * (CELL + GAP)}
          width={CELL}
          height={CELL}
          rx="3"
        >
          <title>{attempts ? `${key}: ${attempts} lượt làm` : `${key}: chưa làm bài`}</title>
        </rect>,
      );
    }
  }

  const width = columns * (CELL + GAP) - GAP;
  const height = 7 * (CELL + GAP) - GAP;
  return (
    <div className="heatmap-scroll">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Lịch hoạt động luyện đề">
        {cells}
      </svg>
      <div className="heatmap-legend">
        <span>Ít</span>
        {[0, 1, 2, 3].map((n) => <i key={n} className={`heat-swatch heat-${n}`} />)}
        <span>Nhiều</span>
      </div>
    </div>
  );
}
