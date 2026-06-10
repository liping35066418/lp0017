const express = require('express');
const router = express.Router();
const { getAllLevels, getLevelById, saveLevelProgress, unlockNextLevel, getProgress, calculateStars } = require('../services/levelService');

router.get('/', (req, res) => {
  try {
    const levels = getAllLevels();
    res.json({
      success: true,
      levels
    });
  } catch (err) {
    console.error('获取关卡列表失败:', err);
    res.status(500).json({
      success: false,
      message: '获取关卡列表失败'
    });
  }
});

router.get('/:id', (req, res) => {
  try {
    const level = getLevelById(req.params.id);
    if (!level) {
      return res.status(404).json({
        success: false,
        message: '关卡不存在'
      });
    }
    res.json({
      success: true,
      level
    });
  } catch (err) {
    console.error('获取关卡详情失败:', err);
    res.status(500).json({
      success: false,
      message: '获取关卡详情失败'
    });
  }
});

router.post('/progress', (req, res) => {
  try {
    const { levelId, score } = req.body;
    const level = getLevelById(levelId);
    if (!level) {
      return res.status(404).json({
        success: false,
        message: '关卡不存在'
      });
    }
    
    const stars = calculateStars(score, level.targetScore);
    const saved = saveLevelProgress(levelId, score);
    
    if (saved) {
      const shouldUnlock = stars >= 1;
      if (shouldUnlock) {
        unlockNextLevel(levelId);
      }
    }

    res.json({
      success: saved,
      stars,
      unlockedNext: stars >= 1
    });
  } catch (err) {
    console.error('保存进度失败:', err);
    res.status(500).json({
      success: false,
      message: '保存进度失败'
    });
  }
});

router.get('/progress/info', (req, res) => {
  try {
    const progress = getProgress();
    res.json({
      success: true,
      progress
    });
  } catch (err) {
    console.error('获取进度失败:', err);
    res.status(500).json({
      success: false,
      message: '获取进度失败'
    });
  }
});

router.post('/unlock-next', (req, res) => {
  try {
    const { levelId } = req.body;
    const newUnlockedLevel = unlockNextLevel(levelId);
    res.json({
      success: true,
      unlockedLevel: newUnlockedLevel
    });
  } catch (err) {
    console.error('解锁关卡失败:', err);
    res.status(500).json({
      success: false,
      message: '解锁关卡失败'
    });
  }
});

module.exports = router;
