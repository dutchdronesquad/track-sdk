const paths = {
  more: "M5 12h.1 M12 12h.1 M19 12h.1",
  close: "M6 6l12 12M6 18L18 6",
  fit: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M9 12h6",
  fullscreen: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  top: "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 12h18M12 3v18",
  rotate:
    "M17 7c3 1 5 2.8 5 5 0 3.3-4.5 6-10 6S2 15.3 2 12c0-3.1 4-5.7 9-6M8 3l3.5 3L8 9.5",
  scene:
    "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 17l5-5 3 3 5-6 5 6M8 7h.5",
  down: "M6 9l6 6 6-6",
  play: "M6 4a1 1 0 0 1 1.5-.85l13 8a1 1 0 0 1 0 1.7l-13 8A1 1 0 0 1 6 20z",
  pause: "M5 4h5v16H5zM14 4h5v16h-5z",
  stop: "M5 4h14q1 0 1 1v14q0 1-1 1H5q-1 0-1-1V5q0-1 1-1z",
};
export function ViewerIcon({ name }: { name: keyof typeof paths }) {
  const solid = name === "play" || name === "pause" || name === "stop";
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={solid ? "currentColor" : "none"}
      stroke={solid ? "none" : "currentColor"}
      strokeWidth={name === "more" ? 3.6 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
