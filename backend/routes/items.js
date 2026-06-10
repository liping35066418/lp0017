const express = require('express');
const router = express.Router();
const { getItems, useItem } = require('../services/itemService');
const { getLevelById } = require('../services/levelService');
const { hasValidMoves } = require('../services/gameLogic');

router.get('/', (req, res) => {
  try {
    const items = getItems();
    res.json({
      success: true,
      items
    });
  } catch (err) {
    console.error('获取道具列表失败:', err);
    res.status(500).json({
      success: false,
      message: '获取道具列表失败'
    });
  }
});

router.post('/use', (req, res) => {
  try {
    const { itemId, grid, levelId, params, currentScore, movesLeft, timeLeft } = req.body;

    if (!itemId || !grid) {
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

    const result = useItem(itemId, grid, params || {}, level.elementTypes);

    if (!result.success) {
      return res.json({
        success: false,
        message: result.message || '道具使用失败'
      });
    }

    const totalScore = (currentScore || 0) + (result.score || 0);
    let gameStatus = 'playing';
    let stars = 0;

    if (totalScore >= level.targetScore) {
      gameStatus = 'won';
      stars = Math.min(3, Math.ceil((totalScore / level.targetScore) * 3));
      if (stars < 1) stars = 1;
    }

    const hasMoves = hasValidMoves(result.newGrid);

    res.json({
      success: true,
      result,
      totalScore,
      gameStatus,
      stars,
      hasValidMoves: hasMoves,
      remainingItems: getItems()
    });
  } catch (err) {
    console.error('使用道具失败:', err);
    res.status(500).json({
      success: false,
      message: '使用道具失败: ' + err.message
    });
  }
});

module.exports = router;
