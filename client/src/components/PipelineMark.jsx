/** The logo: five bars rising from wishlist to offer, in the stage colours. */
export function PipelineMark({ size = 20 }) {
  const bars = ['wishlist', 'applied', 'oa', 'interview', 'offer'];
  return (
    <svg
      className="pipeline-mark"
      width={(size * 21) / 19}
      height={size}
      viewBox="0 0 21 19"
      aria-hidden="true"
    >
      {bars.map((status, index) => {
        const height = 7 + index * 3;
        return (
          <rect
            key={status}
            x={index * 4.5}
            y={19 - height}
            width="3"
            height={height}
            rx="1"
            style={{ fill: `var(--${status})` }}
          />
        );
      })}
    </svg>
  );
}
