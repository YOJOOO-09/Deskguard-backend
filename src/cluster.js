import { DESKS_PER_SECTION, FLOORS, SECTIONS } from './config.js';
import { desks } from './data.js';

const ROWS = SECTIONS.length;
const COLS = DESKS_PER_SECTION;

function buildGrid(floorIndex) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  desks.forEach((d) => {
    if (d.floorIndex === floorIndex) grid[d.row][d.col] = d;
  });
  return grid;
}

function neighborCoords(r, c) {
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(
    ([rr, cc]) => rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS,
  );
}

// Flood-fill (BFS) over the floor grid to find connected groups of available desks
function findConnectedComponents(grid) {
  const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const components = [];

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const desk = grid[r][c];
      if (!desk || desk.status !== 'available' || visited[r][c]) continue;

      const component = [];
      const bfsQueue = [[r, c]];
      visited[r][c] = true;

      while (bfsQueue.length > 0) {
        const [cr, cc] = bfsQueue.shift();
        component.push(grid[cr][cc]);
        for (const [nr, nc] of neighborCoords(cr, cc)) {
          const neighbor = grid[nr][nc];
          if (neighbor && neighbor.status === 'available' && !visited[nr][nc]) {
            visited[nr][nc] = true;
            bfsQueue.push([nr, nc]);
          }
        }
      }
      components.push(component);
    }
  }

  return components;
}

function boundingBoxArea(cells) {
  const rows = cells.map((d) => d.row);
  const cols = cells.map((d) => d.col);
  const height = Math.max(...rows) - Math.min(...rows) + 1;
  const width = Math.max(...cols) - Math.min(...cols) + 1;
  return height * width;
}

// Greedily grow a selection one desk at a time, always picking the neighbor
// that keeps the bounding box smallest — yields the most "huddled together" subset.
function compactSubset(component, count) {
  if (component.length < count) return null;
  if (component.length === count) return component;

  const componentByKey = new Map(component.map((d) => [`${d.row},${d.col}`, d]));
  let best = null;
  let bestScore = Infinity;

  for (const start of component) {
    const selected = [start];
    const selectedKeys = new Set([`${start.row},${start.col}`]);

    while (selected.length < count) {
      let candidate = null;
      let candidateScore = Infinity;

      for (const cell of selected) {
        for (const [nr, nc] of neighborCoords(cell.row, cell.col)) {
          const key = `${nr},${nc}`;
          if (selectedKeys.has(key) || !componentByKey.has(key)) continue;
          const trialScore = boundingBoxArea([...selected, componentByKey.get(key)]);
          if (trialScore < candidateScore) {
            candidateScore = trialScore;
            candidate = componentByKey.get(key);
          }
        }
      }

      if (!candidate) break;
      selected.push(candidate);
      selectedKeys.add(`${candidate.row},${candidate.col}`);
    }

    if (selected.length === count) {
      const score = boundingBoxArea(selected);
      if (score < bestScore) {
        bestScore = score;
        best = selected;
      }
    }
  }

  return best;
}

/**
 * Find the most compact cluster of `count` adjacent available desks.
 * Searches every floor (or a single preferred floor) and returns the
 * cluster with the smallest bounding box.
 */
export function findBestCluster(count, preferredFloorIndex = null) {
  let best = null;
  let bestScore = Infinity;

  const floorIndices = preferredFloorIndex != null ? [preferredFloorIndex] : FLOORS.map((_, i) => i);

  for (const floorIndex of floorIndices) {
    const grid = buildGrid(floorIndex);
    const components = findConnectedComponents(grid);

    for (const component of components) {
      if (component.length < count) continue;
      const subset = compactSubset(component, count);
      if (!subset) continue;

      const score = boundingBoxArea(subset);
      if (score < bestScore) {
        bestScore = score;
        best = { floorIndex, desks: subset };
      }
    }
  }

  if (!best) return null;

  return {
    floor: FLOORS[best.floorIndex],
    floorIndex: best.floorIndex,
    deskIds: best.desks.map((d) => d.id).sort(),
    boundingBoxArea: bestScore,
  };
}
