import { Text, TextStyle } from 'pixi.js';

const LABEL_STYLE = {
  fontFamily: 'Georgia, serif',
  fontSize: 11,
  fontWeight: 'bold',
  fill: '#ffe49e',
  dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
} as const;

/** A name over something, sharp even when the view is zoomed in. */
export function makeLabel(text: string, x: number, y: number, fill: string = LABEL_STYLE.fill): Text {
  const label = new Text({ text, resolution: 2, style: new TextStyle({ ...LABEL_STYLE, fill }) });
  label.anchor.set(0.5, 1);
  label.position.set(x, y);
  return label;
}
