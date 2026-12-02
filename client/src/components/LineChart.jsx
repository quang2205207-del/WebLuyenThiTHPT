// Biểu đồ đường điểm theo thời gian, vẽ bằng SVG (data: mảng điểm thang 10)
export default function LineChart({ data }) {
  const x = (i) => 30 + (i * 580) / Math.max(data.length - 1, 1);
  const y = (v) => 150 - v * 14;
  return (
    <svg viewBox="0 0 640 170" style={{ width: '100%' }}>
      {[0, 5, 10].map((g) => (
        <g key={g}><line x1="30" x2="610" y1={y(g)} y2={y(g)} stroke="currentColor" opacity=".15" /><text x="4" y={y(g) + 4} fontSize="11" fill="currentColor">{g}</text></g>
      ))}
      <polyline fill="none" stroke="#2563eb" strokeWidth="2.5" points={data.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      {data.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="4" fill="#2563eb"><title>{v}</title></circle>)}
    </svg>
  );
}
