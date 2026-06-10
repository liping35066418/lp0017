const express = require('express');
const router = express.Router();
const { saveRecord, getRecords, getStats, clearRecords } = require('../services/recordService');
const { saveLevelProgress, getLevelById, calculateStars, unlockNextLevel } = require('../services/levelService');

router.get('/', (req, res) => {
  try {
    const { levelId, limit } = req.query;
    const records = getRecords(levelId, limit ? parseInt(limit) : 100);
    res.json({
      success: true,
      records
    });
  } catch (err) {
    console.error('获取战绩列表失败:', err);
    res.status(500).json({
      success: false,
      message: '获取战绩列表失败'
    });
  }
});

router.get('/stats', (req, res) => {
  try {
    const stats = getStats();
    res.json({
      success: true,
      stats
    });
  } catch (err) {
    console.error('获取统计数据失败:', err);
    res.status(500).json({
      success: false,
      message: '获取统计数据失败'
    });
  }
});

router.post('/', (req, res) => {
  try {
    const { levelId, score, movesUsed, timeUsed, stars: inputStars } = req.body;

    if (!levelId || score === undefined) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const level = getLevelById(levelId);
    if (!level) {
      return res.status(404).json({
        success: false,
        message: '关卡不存在'
      });
    }

    const stars = inputStars || calculateStars(score, level.targetScore);

    const record = saveRecord({
      levelId,
      score,
      movesUsed,
      timeUsed,
      stars
    });

    if (stars >= 1) {
      saveLevelProgress(levelId, score);
      unlockNextLevel(levelId);
    }

    res.json({
      success: true,
      record,
      stars
    });
  } catch (err) {
    console.error('保存战绩失败:', err);
    res.status(500).json({
      success: false,
      message: '保存战绩失败: ' + err.message
    });
  }
});

router.delete('/', (req, res) => {
  try {
    clearRecords();
    res.json({
      success: true,
      message: '战绩已清空'
    });
  } catch (err) {
    console.error('清空战绩失败:', err);
    res.status(500).json({
      success: false,
      message: '清空战绩失败'
    });
  }
});

module.exports = router;
