const ELEMENT_EMOJIS = {
  red: '❤️',
  blue: '💎',
  green: '🍀',
  yellow: '⭐',
  purple: '🔮',
  orange: '🍊'
};

function generateId() {
  return 'cell_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function generateGrid(gridSize, elementTypes) {
  const grid = [];
  for (let row = 0; row < gridSize; row++) {
    grid[row] = [];
    for (let col = 0; col < gridSize; col++) {
      let type;
      let attempts = 0;
      do {
        type = elementTypes[Math.floor(Math.random() * elementTypes.length)];
        attempts++;
      } while (attempts < 50 && wouldCreateMatch(grid, row, col, type));
      
      grid[row][col] = {
        id: generateId(),
        type: type,
        row: row,
        col: col
      };
    }
  }
  return grid;
}

function wouldCreateMatch(grid, row, col, type) {
  if (col >= 2) {
    if (grid[row][col - 1] && grid[row][col - 2] &&
        grid[row][col - 1].type === type &&
        grid[row][col - 2].type === type) {
      return true;
    }
  }
  if (row >= 2) {
    if (grid[row - 1] && grid[row - 2] &&
        grid[row - 1][col] && grid[row - 2][col] &&
        grid[row - 1][col].type === type &&
        grid[row - 2][col].type === type) {
      return true;
    }
  }
  return false;
}

function deepCopyGrid(grid) {
  return grid.map(row => row.map(cell => ({ ...cell })));
}

function findAllMatches(grid) {
  const gridSize = grid.length;
  const matched = new Set();
  const matchGroups = [];

  for (let row = 0; row < gridSize; row++) {
    let col = 0;
    while (col < gridSize) {
      const type = grid[row][col].type;
      let endCol = col + 1;
      while (endCol < gridSize && grid[row][endCol].type === type) {
        endCol++;
      }
      if (endCol - col >= 3) {
        const group = [];
        for (let c = col; c < endCol; c++) {
          group.push({ row, col: c });
          matched.add(`${row},${c}`);
        }
        matchGroups.push(group);
      }
      col = endCol;
    }
  }

  for (let col = 0; col < gridSize; col++) {
    let row = 0;
    while (row < gridSize) {
      const type = grid[row][col].type;
      let endRow = row + 1;
      while (endRow < gridSize && grid[endRow][col].type === type) {
        endRow++;
      }
      if (endRow - row >= 3) {
        const group = [];
        for (let r = row; r < endRow; r++) {
          if (!matched.has(`${r},${col}`)) {
            group.push({ row: r, col });
            matched.add(`${r},${col}`);
          }
        }
        if (group.length > 0) {
          matchGroups.push(group);
        }
      }
      row = endRow;
    }
  }

  return { matched, matchGroups };
}

function swapCells(grid, cell1, cell2) {
  const temp = grid[cell1.row][cell1.col];
  grid[cell1.row][cell1.col] = grid[cell2.row][cell2.col];
  grid[cell2.row][cell2.col] = temp;

  grid[cell1.row][cell1.col].row = cell1.row;
  grid[cell1.row][cell1.col].col = cell1.col;
  grid[cell2.row][cell2.col].row = cell2.row;
  grid[cell2.row][cell2.col].col = cell2.col;
}

function isAdjacent(cell1, cell2) {
  const rowDiff = Math.abs(cell1.row - cell2.row);
  const colDiff = Math.abs(cell1.col - cell2.col);
  return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}

function removeMatches(grid, matchedCells) {
  const removed = [];
  matchedCells.forEach(pos => {
    const { row, col } = pos;
    if (grid[row][col]) {
      removed.push({ ...grid[row][col] });
      grid[row][col] = null;
    }
  });
  return removed;
}

function dropElements(grid, elementTypes) {
  const gridSize = grid.length;
  const dropInfo = [];

  for (let col = 0; col < gridSize; col++) {
    let writeRow = gridSize - 1;
    for (let row = gridSize - 1; row >= 0; row--) {
      if (grid[row][col] !== null) {
        if (writeRow !== row) {
          grid[writeRow][col] = grid[row][col];
          grid[writeRow][col].row = writeRow;
          grid[writeRow][col].col = col;
          grid[row][col] = null;
          dropInfo.push({
            fromRow: row,
            toRow: writeRow,
            col: col,
            isNew: false
          });
        }
        writeRow--;
      }
    }

    for (let row = writeRow; row >= 0; row--) {
      const type = elementTypes[Math.floor(Math.random() * elementTypes.length)];
      grid[row][col] = {
        id: generateId(),
        type: type,
        row: row,
        col: col
      };
      dropInfo.push({
        fromRow: row - (writeRow + 1),
        toRow: row,
        col: col,
        isNew: true
      });
    }
  }

  return dropInfo;
}

function calculateScoreForGroup(groupSize, cascadeLevel) {
  const baseScore = groupSize * 10;
  const lengthBonus = groupSize > 3 ? (groupSize - 3) * 20 : 0;
  const comboMultiplier = 1 + (cascadeLevel * 0.5);
  return Math.floor((baseScore + lengthBonus) * comboMultiplier);
}

function processSwapAndMatch(originalGrid, cell1, cell2, elementTypes) {
  if (!isAdjacent(cell1, cell2)) {
    return {
      valid: false,
      matched: false,
      matchedCells: [],
      newGrid: originalGrid,
      score: 0,
      comboCount: 0,
      cascadingMatches: 0,
      allMatchedCells: [],
      allDropInfo: []
    };
  }

  const grid = deepCopyGrid(originalGrid);
  swapCells(grid, cell1, cell2);

  let { matched } = findAllMatches(grid);

  if (matched.size === 0) {
    return {
      valid: true,
      matched: false,
      matchedCells: [],
      newGrid: originalGrid,
      score: 0,
      comboCount: 0,
      cascadingMatches: 0,
      allMatchedCells: [],
      allDropInfo: []
    };
  }

  let totalScore = 0;
  let cascadeLevel = 0;
  const allMatchedCells = [];
  const allDropInfo = [];

  while (true) {
    const matchResult = findAllMatches(grid);
    if (matchResult.matched.size === 0) break;

    const matchedPositions = Array.from(matchResult.matched).map(s => {
      const [r, c] = s.split(',').map(Number);
      return { row: r, col: c };
    });

    matchedPositions.forEach(pos => {
      allMatchedCells.push({
        ...grid[pos.row][pos.col],
        cascadeLevel
      });
    });

    let cascadeScore = 0;
    matchResult.matchGroups.forEach(group => {
      cascadeScore += calculateScoreForGroup(group.length, cascadeLevel);
    });
    totalScore += cascadeScore;

    removeMatches(grid, matchedPositions);
    const dropInfo = dropElements(grid, elementTypes);
    allDropInfo.push({
      cascadeLevel,
      dropInfo
    });

    cascadeLevel++;
  }

  return {
    valid: true,
    matched: true,
    matchedCells: allMatchedCells,
    newGrid: grid,
    score: totalScore,
    comboCount: cascadeLevel > 1 ? cascadeLevel : 0,
    cascadingMatches: cascadeLevel,
    allMatchedCells,
    allDropInfo
  };
}

function hasValidMoves(grid) {
  const gridSize = grid.length;
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const neighbors = [
        { row: row, col: col + 1 },
        { row: row + 1, col: col }
      ];
      for (const neighbor of neighbors) {
        if (neighbor.row < gridSize && neighbor.col < gridSize) {
          const testGrid = deepCopyGrid(grid);
          swapCells(testGrid, { row, col }, neighbor);
          const { matched } = findAllMatches(testGrid);
          if (matched.size > 0) return true;
        }
      }
    }
  }
  return false;
}

function shuffleGrid(grid, elementTypes) {
  const gridSize = grid.length;
  const allCells = [];
  
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      allCells.push(grid[row][col].type);
    }
  }

  let attempts = 0;
  do {
    for (let i = allCells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allCells[i], allCells[j]] = [allCells[j], allCells[i]];
    }

    let idx = 0;
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        grid[row][col].type = allCells[idx++];
        grid[row][col].row = row;
        grid[row][col].col = col;
      }
    }
    attempts++;
  } while (attempts < 100 && (!hasValidMoves(grid) || findAllMatches(grid).matched.size > 0));

  return grid;
}

module.exports = {
  ELEMENT_EMOJIS,
  generateGrid,
  findAllMatches,
  swapCells,
  isAdjacent,
  processSwapAndMatch,
  deepCopyGrid,
  hasValidMoves,
  shuffleGrid,
  dropElements,
  removeMatches
};
