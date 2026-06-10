const { readData, writeData } = require('./dataStore');

const LEVELS_FILE = 'levels.json';
const PROGRESS_FILE = 'progress.json';

function getAllLevels() {
  const levels = readData(LEVELS_FILE, []);
  const progress = readData(PROGRESS_FILE, {
    unlockedLevel: 1,
    starsPerLevel: {},
    bestScores: {}
  });

  return levels.map(level => ({
    ...level,
    unlocked: level.id <= progress.unlockedLevel,
    stars: progress.starsPerLevel[level.id] || 0,
    bestScore: progress.bestScores[level.id] || 0
  }));
}

function getLevelById(id) {
  const levels = getAllLevels();
  const level = levels.find(l => l.id === parseInt(id));
  return level || null;
}

function calculateStars(score, targetScore) {
  const ratio = score / targetScore;
  if (ratio >= 2.0) return 3;
  if (ratio >= 1.5) return 2;
  if (ratio >= 1.0) return 1;
  return 0;
}

function saveLevelProgress(levelId, score) {
  const progress = readData(PROGRESS_FILE, {
    playerId: 'player_001',
    unlockedLevel: 1,
    starsPerLevel: {},
    bestScores: {},
    itemCounts: {
      bomb: 3,
      row_clear: 2,
      col_clear: 2,
      color_clear: 1,
      shuffle: 3
    }
  });

  const level = getLevelById(levelId);
  if (!level) return false;

  const stars = calculateStars(score, level.targetScore);
  
  const oldBest = progress.bestScores[levelId] || 0;
  if (score > oldBest) {
    progress.bestScores[levelId] = score;
  }
  
  const oldStars = progress.starsPerLevel[levelId] || 0;
  if (stars > oldStars) {
    progress.starsPerLevel[levelId] = stars;
  }

  const nextLevelId = parseInt(levelId) + 1;
  if (stars >= 1 && nextLevelId > progress.unlockedLevel) {
    progress.unlockedLevel = nextLevelId;
  }

  return writeData(PROGRESS_FILE, progress);
}

function unlockNextLevel(currentLevelId) {
  const progress = readData(PROGRESS_FILE, {
    unlockedLevel: 1,
    starsPerLevel: {},
    bestScores: {}
  });

  const nextLevel = parseInt(currentLevelId) + 1;
  if (nextLevel > progress.unlockedLevel) {
    progress.unlockedLevel = nextLevel;
    writeData(PROGRESS_FILE, progress);
  }

  return progress.unlockedLevel;
}

function getProgress() {
  const progress = readData(PROGRESS_FILE, {
    playerId: 'player_001',
    unlockedLevel: 1,
    starsPerLevel: {},
    bestScores: {},
    itemCounts: {
      bomb: 3,
      row_clear: 2,
      col_clear: 2,
      color_clear: 1,
      shuffle: 3
    }
  });

  return progress;
}

module.exports = {
  getAllLevels,
  getLevelById,
  calculateStars,
  saveLevelProgress,
  unlockNextLevel,
  getProgress
};
