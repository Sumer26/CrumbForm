// Match the cake's rendered scale without stretching its canvas.
export function previewTransform(from, to, software = false) {
  if (
    ![from.width, from.height, to.width, to.height]
      .every(n => n > 0 && Number.isFinite(n))
  ) {
    return 'none';
  }

  const size = rect => software
    ? Math.min(rect.width / 600, rect.height / 460)
    : rect.height;

  const scale = size(from) / size(to);

  const x =
    from.left + from.width / 2 -
    to.left - to.width / 2;

  const y =
    from.top + from.height / 2 -
    to.top - to.height / 2;

  return `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
}