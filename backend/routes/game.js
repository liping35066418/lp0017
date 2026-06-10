const express = require('express');
const router = express.Router();
const { generateGrid, processSwapAndMatch, findAllMatches, hasValidMoves } = require('../services/gameLogic');
const { getLevelById, calculateStars } = require('../services/levelService');

router.post('/init/:levelId', (req, res) => {
  try {
    const { levelId } = req.params;
    const level = getLevelById(levelId);
    
    if (!level) {
      return res.status(404).json({
        success: false,
        message: '关卡不存在'
      });
    }

    if (!level.unlocked) {
      return res.status(403).json({
        success: false,
        message: '关卡未解锁'
      });
    }

    let grid;
    let attempts = 0;
    do {
      grid = generateGrid(level.gridSize, level.elementTypes);
      attempts++;
    } while (attempts < 50 && !hasValidMoves(grid));

    res.json({
      success: true,
      grid,
      level,
      elementEmojis: {
        red: '❤️',
        blue: '💎',
        green: '🍀',
        yellow: '⭐',
        purple: '🔮',
        orange: '🍊'
      }
    });
  } catch (err) {
    console.error('初始化游戏失败:', err);
    res.status(500).json({
      success: false,
      message: '初始化游戏失败: ' + err.message
    });
  }
});

router.post('/swap', (req, res) => {
  try {
    const { grid, cell1, cell2, currentScore, levelId, movesLeft, timeLeft } = req.body;
    
    const level = getLevelById(levelId);
    if (!level) {
      return res.status(404).json({
        success: false,
        message: '关卡不存在'
      });
    }

    if (!grid || !cell1 || !cell2) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const result = processSwapAndMatch(grid, cell1, cell2, level.elementTypes);

    if (!result.valid) {
      return res.json({
        success: true,
        valid: false,
        message: '元素不相邻',
        grid: grid
      });
    }

    if (!result.matched) {
      return res.json({
        success: true,
        valid: true,
        matched: false,
        message: '交换后无消除',
        grid: grid
      });
    }

    const totalScore = (currentScore || 0) + result.score;
    let gameStatus = 'playing';
    let stars = 0;

    let newMovesLeft = movesLeft;
    let newTimeLeft = timeLeft;

    if (level.moves > 0) {
      newMovesLeft = Math.max(0, (movesLeft || level.moves) - 1);
      if (totalScore >= level.targetScore) {
        gameStatus = 'won';
        stars = calculateStars(totalScore, level.targetScore);
      } else if (newMovesLeft <= 0) {
        gameStatus = 'lost';
      }
    } else if (level.timeLimit > 0) {
      if (totalScore >= level.targetScore) {
        gameStatus = 'won';
        stars = calculateStars(totalScore, level.targetScore);
      }
    }

    const hasMoves = hasValidMoves(result.newGrid);

    res.json({
      success: true,
      valid: true,
      matched: true,
      result,
      totalScore,
      gameStatus,
      stars,
      movesLeft: newMovesLeft,
      timeLeft: newTimeLeft,
      hasValidMoves: hasMoves
    });
  } catch (err) {
    console.error('交换处理失败:', err);
    res.status(500).json({
      success: false,
      message: '交换处理失败: ' + err.message
    });
  }
});

router.post('/validate', (req, res) => {
  try {
    const { levelId, score, movesLeft, timeLeft } = req.body;
    const level = getLevelById(levelId);
    
    if (!level) {
      return res.status(404).json({
        success: false,
        message: '关卡不存在'
      });
    }

    let gameStatus = 'playing';
    let stars = 0;
    const finalScore = score || 0;

    if (finalScore >= level.targetScore) {
      gameStatus = 'won';
      stars = calculateStars(finalScore, level.targetScore);
    } else {
      if (level.moves > 0 && movesLeft <= 0) {
        gameStatus = 'lost';
      } else if (level.timeLimit > 0 && timeLeft <= 0) {
        gameStatus = 'lost';
      }
    }

    res.json({
      success: true,
      gameStatus,
      stars,
      score: finalScore,
      targetScore: level.targetScore
    });
  } catch (err) {
    console.error('游戏校验失败:', err);
    res.status(500).json({
      success: false,
      message: '游戏校验失败'
    });
  }
});

module.exports = router;
