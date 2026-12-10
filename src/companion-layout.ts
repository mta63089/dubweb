export type Position = { x: number; y: number };
export type Viewport = { width: number; height: number };
export const defaultPosition: Position = { x: 1, y: 1 };
export const avatarWidth = 112;
export const avatarHeight = 132;
export const gutter = 18;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function normalizePosition(value: unknown): Position {
  if (
    typeof value !== "object" ||
    value === null ||
    !("x" in value) ||
    !("y" in value) ||
    typeof value.x !== "number" ||
    typeof value.y !== "number" ||
    !Number.isFinite(value.x) ||
    !Number.isFinite(value.y)
  )
    return { ...defaultPosition };
  return { x: clamp(value.x), y: clamp(value.y) };
}
export function travel(view: Viewport) {
  return {
    x: Math.max(0, view.width - avatarWidth - 2 * gutter),
    y: Math.max(0, view.height - avatarHeight - 2 * gutter),
  };
}
export function movePosition(
  origin: Position,
  dx: number,
  dy: number,
  view: Viewport,
): Position {
  const room = travel(view);
  return {
    x: room.x ? clamp(origin.x + dx / room.x) : 0,
    y: room.y ? clamp(origin.y + dy / room.y) : 0,
  };
}
export function companionLayout(position: Position, view: Viewport) {
  const range = travel(view);
  const left = gutter + position.x * range.x;
  const top = gutter + position.y * range.y;
  const below = top < (view.height - avatarHeight) / 2;
  const alignRight = left + avatarWidth / 2 > view.width / 2;
  const panelWidth = Math.max(0, Math.min(350, view.width - 2 * gutter));
  const panelLeft = Math.max(
    gutter,
    Math.min(
      view.width - gutter - panelWidth,
      alignRight ? left + avatarWidth - panelWidth : left,
    ),
  );
  const available = Math.max(
    0,
    below ? view.height - top - avatarHeight - gutter - 6 : top - gutter - 6,
  );
  return { left, top, below, alignRight, panelWidth, panelLeft, available };
}
