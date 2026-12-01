import {OrnamentPosition} from '../types/advent';

/**
 * Génère une pyramide harmonieuse de 24 ornements adaptée à la silhouette
 * exacte de chaque grand sapin en gros plan.
 */
function buildPyramid(
  centerXTop: number,
  centerXBottom: number,
  topY: number,
  bottomY: number,
  halfWidthBottom: number
): OrnamentPosition[] {
  const specs: Array<{day: number; row: number; colOffset: number; type: OrnamentPosition['type']; hue: OrnamentPosition['hue']}> = [
    // Sommet (Jour 24)
    {day: 24, row: 0, colOffset: 0, type: 'star', hue: 'gold'},

    // Rangée 1 (2)
    {day: 19, row: 1, colOffset: -0.55, type: 'bauble', hue: 'frost'},
    {day: 12, row: 1, colOffset: 0.55, type: 'lantern', hue: 'copper'},

    // Rangée 2 (3)
    {day: 7, row: 2, colOffset: -0.85, type: 'bauble', hue: 'gold'},
    {day: 21, row: 2, colOffset: 0, type: 'bauble', hue: 'copper'},
    {day: 3, row: 2, colOffset: 0.85, type: 'bauble', hue: 'frost'},

    // Rangée 3 (4)
    {day: 15, row: 3, colOffset: -0.92, type: 'lantern', hue: 'copper'},
    {day: 1, row: 3, colOffset: -0.3, type: 'bauble', hue: 'gold'},
    {day: 9, row: 3, colOffset: 0.32, type: 'bauble', hue: 'emerald'},
    {day: 18, row: 3, colOffset: 0.92, type: 'bauble', hue: 'frost'},

    // Rangée 4 (5)
    {day: 5, row: 4, colOffset: -0.95, type: 'bauble', hue: 'frost'},
    {day: 14, row: 4, colOffset: -0.47, type: 'bauble', hue: 'copper'},
    {day: 22, row: 4, colOffset: 0.02, type: 'lantern', hue: 'gold'},
    {day: 8, row: 4, colOffset: 0.49, type: 'bauble', hue: 'gold'},
    {day: 11, row: 4, colOffset: 0.94, type: 'bauble', hue: 'copper'},

    // Rangée 5 (5)
    {day: 2, row: 5, colOffset: -0.94, type: 'bauble', hue: 'gold'},
    {day: 16, row: 5, colOffset: -0.47, type: 'bauble', hue: 'emerald'},
    {day: 6, row: 5, colOffset: 0.02, type: 'lantern', hue: 'copper'},
    {day: 20, row: 5, colOffset: 0.48, type: 'bauble', hue: 'frost'},
    {day: 13, row: 5, colOffset: 0.93, type: 'bauble', hue: 'gold'},

    // Rangée 6 (4 - bas des branches)
    {day: 4, row: 6, colOffset: -0.78, type: 'gift', hue: 'copper'},
    {day: 10, row: 6, colOffset: -0.25, type: 'gift', hue: 'gold'},
    {day: 17, row: 6, colOffset: 0.28, type: 'gift', hue: 'frost'},
    {day: 23, row: 6, colOffset: 0.78, type: 'gift', hue: 'copper'},
  ];

  const totalRows = 6;
  return specs.map((s) => {
    const t = s.row / totalRows;
    const cx = centerXTop + (centerXBottom - centerXTop) * t;
    const y = topY + (bottomY - topY) * t + (s.colOffset === 0 ? 0 : (Math.abs(s.colOffset) * 1.1));
    const rowSpread = 5 + halfWidthBottom * Math.pow(t, 0.88);
    const x = Math.min(93, Math.max(8, cx + s.colOffset * rowSpread));
    return {
      day: s.day,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      type: s.type,
      hue: s.hue,
    };
  });
}

const SALON_TREE_LAYOUTS: OrnamentPosition[][] = [
  // Variant 0 (centered_salon_tree_1 : sapin centré, étoile à y=23%)
  buildPyramid(50, 50, 23, 72, 24),
  // Variant 1 (centered_salon_tree_2 : grand sapin centré, étoile à y=16.5%)
  buildPyramid(50, 50, 16.5, 76, 29),
  // Variant 2 (centered_salon_tree_3 : sapin centré, étoile à y=20%)
  buildPyramid(50, 50, 20, 75, 26),
];

export const ORNAMENT_LAYOUT_CENTERED: OrnamentPosition[] = buildPyramid(
  50,
  50,
  12,
  74,
  26
);

export function getOrnamentLayout(
  isCustomDriveTree: boolean,
  variantIndex: number
): OrnamentPosition[] {
  if (isCustomDriveTree) {
    return ORNAMENT_LAYOUT_CENTERED;
  }
  return SALON_TREE_LAYOUTS[variantIndex % SALON_TREE_LAYOUTS.length];
}
