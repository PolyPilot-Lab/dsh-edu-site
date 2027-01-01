// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (c) 2026 PolyPilot-Lab / DSH-EDU Contributors
// Adapted 2027-01-02 from DSH-EDU v2.1.0's EduStrokeFormulaLayout and stroke tables.
// https://github.com/PolyPilot-Lab/dsh-edu/blob/91780b8833f3a411daddc79dd32ddb3bbb5ee1ec/app/lib/ui/board/edu_board_stroke_font.dart
// Midpoint quadratic smoothing and the original 0.10 italic slant are baked in.
// Each 100-unit em has baseline y=80. Use round caps/joins and 8 units between glyphs.
// Advance widths before spacing: ∫ 44, 3 54, x 50, ² 36, d 54, = 56, 8 54, b 54, 0 56, 2 54.

export const ink: Record<string, string[]> = {
  '∫': ['M38 12 Q28 4 25 13 Q22 22 21 37 Q20 52 19 68 Q18 84 15 91 Q12 98 8 95 L4 92'],
  '3': [
    'M10 22 Q26 14 35 17 Q44 20 45 27 Q46 34 35 40 Q24 46 35 50 Q46 54 47 62 Q48 70 39 75 Q30 80 20 77 L10 74',
  ],
  x: ['M12.2 38 L44 80', 'M48.2 38 L8 80'],
  '²': ['M4 16 Q12 6 19 6 Q26 6 29 10.5 Q32 15 30 19.5 Q28 24 17 33 Q6 42 20 42 L34 42'],
  d: [
    'M47.4 46 Q34.4 36 25 40 Q15.6 44 12.8 52 Q10 60 12.2 68 Q14.4 76 23.2 78 Q32 80 38.6 74 L45.2 68',
    'M51.2 8 L44 80',
  ],
  '=': ['M8 40 L48 40', 'M8 60 L48 60'],
  b: [
    'M17.2 8 L10 80',
    'M13.2 48 Q28.4 36 37.1 39 Q45.8 42 48 50 Q50.2 58 46.3 67 Q42.4 76 33.2 78 Q24 80 17.5 75 L11 70',
  ],
  '0': [
    'M28 14 Q10 24 8 36 Q6 48 9 60 Q12 72 20 76 Q28 80 36.5 75 Q45 70 47.5 58 Q50 46 47 34 Q44 22 36 18 L28 14',
  ],
  '³': [
    'M13 10 Q27.5 5 32.7 8 Q37.9 11 36.45 15.5 Q35 20 27.8 22 Q20.6 24 28.8 27 Q37 30 36.05 34.5 Q35.1 39 28.4 41 Q21.7 43 15.9 41 L10.1 39',
  ],
};
