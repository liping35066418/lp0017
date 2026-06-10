const { readData, writeData } = require('./dataStore');
const { 
  deepCopyGrid, 
  removeMatches, 
  dropElements, 
  findAllMatches,
  generateGrid 
} = require('./gameLogic');

const PROGRESS_FILE = 'progress.json';

const ITEM_DEFS = {
  bomb: {
    id: 'bomb',
    name: '炸弹',
    icon: '💣',
    effect: 'bomb',
    description: '消除3x3范围内的所有元素'
  },
  row_clear: {
    id: 'row_clear',
    name: '横消',
    icon: '➡️',
    effect: 'row_clear',
    description: '消除整行元素'
  },
  col_clear: {
    id: 'col_clear',
    name: '纵消',
    icon: '⬇️',
    effect: 'col_clear',
    description: '消除整列元素'
  },
  color_clear: {
    id: 'color_clear',
    name: '同色消',
    icon: '🎨',
    effect: 'color_clear',
    description: '消除所有同色元素'
  },
  shuffle: {
    id: 'shuffle',
    name: '重排',
    icon: '🔀',
    effect: 'shuffle',
    description: '重新排列所有元素'
  }
};

function getItemCounts() {
  const progress = readData(PROGRESS_FILE, {
    itemCounts: {
      bomb: 3,
      row_clear: 2,
      col_clear: 2,
      color_clear: 1,
      shuffle: 3
    }
  });
  return progress.itemCounts;
}

function getItems() {
  const counts = getItemCounts();
  return Object.values(ITEM_DEFS).map(item => ({
    ...item,
    count: counts[item.id] || 0
  }));
}

function decrementItem(itemId) {
  const progress = readData(PROGRESS_FILE, {
    itemCounts: {
      bomb: 3,
      row_clear: 2,
      col_clear: 2,
      color_clear: 1,
      shuffle: 3
    }
  });

  if (!progress.itemCounts[itemId] || progress.itemCounts[itemId] <= 0) {
    return false;
  }

  progress.itemCounts[itemId]--;
  writeData(PROGRESS_FILE, progress);
  return true;
}

function useBomb(grid, targetRow, targetCol, elementTypes) {
  const newGrid = deepCopyGrid(grid);
  const gridSize = newGrid.length;
  const matchedCells = [];

  for (let r = targetRow - 1; r <= targetRow + 1; r++) {
    for (let c = targetCol - 1; c <= targetCol + 1; c++) {
      if (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
        matchedCells.push({ row: r, col: c });
      }
    }
  }

  const removed = removeMatches(newGrid, matchedCells);
  const dropInfo = dropElements(newGrid, elementTypes);
  
  let score = removed.length * 15;

  return {
    success: true,
    newGrid,
    matchedCells: removed,
    dropInfo,
    score
  };
}

function useRowClear(grid, targetRow, elementTypes) {
  const newGrid = deepCopyGrid(grid);
  const gridSize = newGrid.length;
  const matchedCells = [];

  for (let c = 0; c < gridSize; c++) {
    matchedCells.push({ row: targetRow, col: c });
  }

  const removed = removeMatches(newGrid, matchedCells);
  const dropInfo = dropElements(newGrid, elementTypes);
  
  let score = removed.length * 12;

  return {
    success: true,
    newGrid,
    matchedCells: removed,
    dropInfo,
    score
  };
}

function useColClear(grid, targetCol, elementTypes) {
  const newGrid = deepCopyGrid(grid);
  const gridSize = newGrid.length;
  const matchedCells = [];

  for (let r = 0; r < gridSize; r++) {
    matchedCells.push({ row: r, col: targetCol });
  }

  const removed = removeMatches(newGrid, matchedCells);
  const dropInfo = dropElements(newGrid, elementTypes);
  
  let score = removed.length * 12;

  return {
    success: true,
    newGrid,
    matchedCells: removed,
    dropInfo,
    score
  };
}

function useColorClear(grid, targetType, elementTypes) {
  const newGrid = deepCopyGrid(grid);
  const gridSize = newGrid.length;
  const matchedCells = [];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (newGrid[r][c] && newGrid[r][c].type === targetType) {
        matchedCells.push({ row: r, col: c });
      }
    }
  }

  const removed = removeMatches(newGrid, matchedCells);
  const dropInfo = dropElements(newGrid, elementTypes);
  
  let score = removed.length * 20;

  return {
    success: true,
    newGrid,
    matchedCells: removed,
    dropInfo,
    score
  };
}

function useShuffle(grid, elementTypes) {
  const gridSize = grid.length;
  const newGrid = generateGrid(gridSize, elementTypes);

  return {
    success: true,
    newGrid,
    matchedCells: [],
    dropInfo: [],
    score: 0,
    shuffled: true
  };
}

function useItem(itemId, grid, params, elementTypes) {
  if (!decrementItem(itemId)) {
    return {
      success: false,
      message: '道具数量不足'
    };
  }

  switch (itemId) {
    case 'bomb':
      return useBomb(grid, params.row, params.col, elementTypes);
    case 'row_clear':
      return useRowClear(grid, params.row, elementTypes);
    case 'col_clear':
      return useColClear(grid, params.col, elementTypes);
    case 'color_clear':
      return useColorClear(grid, params.colorType, elementTypes);
    case 'shuffle':
      return useShuffle(grid, elementTypes);
    default:
      return {
        success: false,
        message: '未知道具类型'
      };
  }
}

module.exports = {
  ITEM_DEFS,
  getItems,
  getItemCounts,
  useItem,
  useBomb,
  useRowClear,
  useColClear,
  useColorClear,
  useShuffle
};
