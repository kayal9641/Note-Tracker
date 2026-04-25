
export interface Allocation {
  type: string;
  page: number;
  size: 'K' | 'L';
  quantityPerStudent: number;
}

export const CLASS_ALLOCATIONS: Record<string, Allocation[]> = {
  'LKG': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 2 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 2 },
    { type: 'CHECKED', page: 192, size: 'K', quantityPerStudent: 2 }
  ],
  'UKG': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 4 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 2 },
    { type: 'CHECKED', page: 192, size: 'K', quantityPerStudent: 2 },
    { type: '4 LINE', page: 80, size: 'K', quantityPerStudent: 3 }
  ],
  'I - II': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 5 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 4 },
    { type: 'MATHS RULED', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: '4 LINE', page: 80, size: 'K', quantityPerStudent: 5 },
    { type: '2 LINE', page: 80, size: 'K', quantityPerStudent: 3 },
    { type: 'MATHS RULED', page: 80, size: 'K', quantityPerStudent: 2 },
    { type: 'COMPOS', page: 80, size: 'L', quantityPerStudent: 2 }
  ],
  'III': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 7 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 3 },
    { type: 'MATHS RULED', page: 192, size: 'K', quantityPerStudent: 4 },
    { type: '4 LINE', page: 80, size: 'K', quantityPerStudent: 6 },
    { type: '2 LINE', page: 80, size: 'K', quantityPerStudent: 4 },
    { type: 'COMPOS', page: 80, size: 'L', quantityPerStudent: 2 }
  ],
  'IV': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 3 },
    { type: 'RULED', page: 192, size: 'K', quantityPerStudent: 6 },
    { type: 'MATHS RULED', page: 192, size: 'K', quantityPerStudent: 4 },
    { type: 'OSR', page: 192, size: 'K', quantityPerStudent: 2 },
    { type: '2 LINE', page: 80, size: 'K', quantityPerStudent: 1 },
    { type: 'RULED', page: 80, size: 'K', quantityPerStudent: 6 },
    { type: 'OSR', page: 80, size: 'K', quantityPerStudent: 1 },
    { type: 'COMPOS', page: 80, size: 'L', quantityPerStudent: 2 }
  ],
  'V': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: 'RULED', page: 192, size: 'K', quantityPerStudent: 11 },
    { type: 'MATHS RULED', page: 192, size: 'K', quantityPerStudent: 4 },
    { type: 'OSR', page: 192, size: 'K', quantityPerStudent: 4 },
    { type: 'RULED', page: 80, size: 'K', quantityPerStudent: 4 },
    { type: 'COMPOS', page: 80, size: 'L', quantityPerStudent: 2 }
  ],
  'VI - VII': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 6 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 6 },
    { type: 'MATHS UNRULED', page: 192, size: 'L', quantityPerStudent: 4 },
    { type: 'COMPOS', page: 80, size: 'L', quantityPerStudent: 2 },
    { type: 'GEOMENTRY', page: 80, size: 'L', quantityPerStudent: 1 },
    { type: 'GRAPH', page: 80, size: 'L', quantityPerStudent: 1 },
    { type: 'UNRULED', page: 80, size: 'L', quantityPerStudent: 3 },
    { type: 'RULED', page: 80, size: 'L', quantityPerStudent: 3 }
  ],
  'VIII': [
    { type: '4 LINE', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: '2 LINE', page: 192, size: 'K', quantityPerStudent: 1 },
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 6 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 8 },
    { type: 'MATHS UNRULED', page: 192, size: 'L', quantityPerStudent: 4 },
    { type: 'COMPOS', page: 80, size: 'L', quantityPerStudent: 2 },
    { type: 'GEOMENTRY', page: 80, size: 'L', quantityPerStudent: 1 },
    { type: 'UNRULED', page: 80, size: 'L', quantityPerStudent: 3 },
    { type: 'GRAPH', page: 40, size: 'L', quantityPerStudent: 2 }
  ],
  'IX': [
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 6 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 7 },
    { type: 'MATHS UNRULED', page: 192, size: 'L', quantityPerStudent: 6 },
    { type: 'UNRULED', page: 120, size: 'L', quantityPerStudent: 2 },
    { type: 'GRAPH', page: 120, size: 'L', quantityPerStudent: 2 },
    { type: 'COMPOSITION', page: 120, size: 'L', quantityPerStudent: 2 }
  ],
  'X': [
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 2 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 3 },
    { type: 'MATHS UNRULED', page: 192, size: 'L', quantityPerStudent: 6 },
    { type: 'UNRULED', page: 120, size: 'L', quantityPerStudent: 2 },
    { type: 'GRAPH', page: 120, size: 'L', quantityPerStudent: 2 }
  ],
  'XI,XII A': [
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 4 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 7 },
    { type: 'MATHS UNRULED', page: 192, size: 'L', quantityPerStudent: 15 }
  ],
  'XI,XII B': [
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 4 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 9 },
    { type: 'MATHS UNRULED', page: 192, size: 'L', quantityPerStudent: 15 }
  ],
  'XI,XII E': [
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 4 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 8 }
  ],
  'XI,XII D': [
    { type: 'RULED', page: 192, size: 'L', quantityPerStudent: 4 },
    { type: 'UNRULED', page: 192, size: 'L', quantityPerStudent: 6 },
    { type: 'ACCOUNTANCY', page: 192, size: 'L', quantityPerStudent: 6 }
  ]
};

export const CLASSES = [
  "LKG", "UKG", "I - II", "III", "IV", "V", "VI - VII", "VIII", "IX", "X", "XI,XII A", "XI,XII B", "XI,XII E", "XI,XII D"
];
