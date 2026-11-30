import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

interface QrMatrixProps {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
}

const GRID = 21;

function isFinderCell(r: number, c: number): boolean {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= GRID - 7;
  const inBottomLeft = r >= GRID - 7 && c < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function finderValue(r: number, c: number): boolean {
  const lr = r >= GRID - 7 ? r - (GRID - 7) : r;
  const lc = c >= GRID - 7 ? c - (GRID - 7) : c;
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
  return false;
}

export function QrMatrix({
  value,
  size = 160,
  color = '#1A2542',
  backgroundColor = '#FFFFFF',
}: QrMatrixProps) {
  const cells = useMemo(() => {
    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    const matrix: boolean[][] = [];
    for (let r = 0; r < GRID; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < GRID; c++) {
        if (isFinderCell(r, c)) {
          row.push(finderValue(r, c));
        } else if (
          (r === 7 && c < 8) ||
          (c === 7 && r < 8) ||
          (r === 7 && c >= GRID - 8) ||
          (c === GRID - 8 && r < 8) ||
          (r === GRID - 8 && c < 8) ||
          (c === 7 && r >= GRID - 8)
        ) {
          row.push(false);
        } else {
          seed ^= (r * 31 + c * 17) + 0x9e3779b9;
          seed = Math.imul(seed, 0x85ebca6b);
          row.push(((seed >>> 16) & 1) === 1);
        }
      }
      matrix.push(row);
    }
    return matrix;
  }, [value]);

  const cellSize = size / GRID;

  return (
    <View style={{ width: size, height: size, backgroundColor, borderRadius: 8, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} fill={backgroundColor} />
        {cells.map((row, r) =>
          row.map((active, c) =>
            active ? (
              <Rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize + 0.2}
                height={cellSize + 0.2}
                rx={cellSize * 0.14}
                fill={color}
              />
            ) : null
          )
        )}
      </Svg>
    </View>
  );
}
