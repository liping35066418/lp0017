const { readData, writeData } = require('./dataStore');
const { calculateStars } = require('./levelService');

const RECORDS_FILE = 'records.json';

function generateId() {
  return 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function saveRecord(recordData) {
  const records = readData(RECORDS_FILE, []);
  
  const record = {
    id: generateId(),
    levelId: recordData.levelId,
    score: recordData.score,
    stars: recordData.stars || calculateStars(recordData.score, recordData.targetScore || 0),
    movesUsed: recordData.movesUsed || 0,
    timeUsed: recordData.timeUsed || 0,
    timestamp: Date.now()
  };

  records.unshift(record);
  writeData(RECORDS_FILE, records);
  return record;
}

function getRecords(levelId = null, limit = 100) {
  let records = readData(RECORDS_FILE, []);
  
  if (levelId) {
    records = records.filter(r => r.levelId === parseInt(levelId));
  }

  records.sort((a, b) => b.timestamp - a.timestamp);
  
  if (limit && records.length > limit) {
    records = records.slice(0, limit);
  }

  return records;
}

function getStats() {
  const records = readData(RECORDS_FILE, []);
  
  if (records.length === 0) {
    return {
      totalGames: 0,
      totalScore: 0,
      avgStars: 0,
      highestScore: 0,
      levelsCleared: 0
    };
  }

  const totalGames = records.length;
  const totalScore = records.reduce((sum, r) => sum + r.score, 0);
  const totalStars = records.reduce((sum, r) => sum + r.stars, 0);
  const highestScore = Math.max(...records.map(r => r.score));
  const uniqueLevels = new Set(records.filter(r => r.stars >= 1).map(r => r.levelId));

  return {
    totalGames,
    totalScore,
    avgStars: parseFloat((totalStars / totalGames).toFixed(2)),
    highestScore,
    levelsCleared: uniqueLevels.size
  };
}

function clearRecords() {
  writeData(RECORDS_FILE, []);
  return true;
}

module.exports = {
  saveRecord,
  getRecords,
  getStats,
  clearRecords
};
