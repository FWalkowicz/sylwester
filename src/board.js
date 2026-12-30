export const FINISH = 47;
export const COLORS = [
  "#b8f36a", "#c2a0ff", "#ff9485", "#79d9f2", "#f7cf69", "#f595d0",
  "#66ddbc", "#89aaff", "#edb58a", "#d0dc82", "#c4c4ec", "#ffb4be",
];
export function playerColor(marker) {
  return COLORS[marker - 1] ?? `hsl(${Math.round((marker * 137.508) % 360)} 65% 75%)`;
}
const pattern = ["task", "task", "surprise", "task", "rest", "task"];
export const BOARD = Array.from({ length: 48 }, (_, position) => {
  const row = Math.floor(position / 8);
  const offset = position % 8;
  return {
    position,
    row,
    column: row % 2 ? 7 - offset : offset,
    type: position === 0 ? "start" : position === FINISH ? "finish" : pattern[(position - 1) % 6],
    direction: position === FINISH ? "" : offset === 7 ? "↓" : row % 2 ? "←" : "→",
  };
});
export const FIELD_LABELS = {
  start: "Start", finish: "Meta", task: "Zadanie", surprise: "Niespodzianka", rest: "Odpoczynek",
};
