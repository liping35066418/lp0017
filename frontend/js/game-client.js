(function() {
  const urlParams = new URLSearchParams(window.location.search);
  const levelId = parseInt(urlParams.get('level') || '1');

  const loadingMask = document.getElementById('loadingMask');
  const gameBoard = document.getElementById('gameBoard');
  const boardWrapper = document.querySelector('.game-board-wrapper');
  const flashOverlay = document.getElementById('flashOverlay');
  const scoreDisplay = document.getElementById('scoreDisplay');
  const movesDisplay = document.getElementById('movesDisplay');
  const movesCard = document.getElementById('movesCard');
  const timeDisplay = document.getElementById('timeDisplay');
  const timeCard = document.getElementById('timeCard');
  const levelNameEl = document.getElementById('levelName');
  const levelTargetEl = document.getElementById('levelTarget');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const comboTextEl = document.getElementById('comboText');
  const itemsList = document.getElementById('itemsList');
  const modalMask = document.getElementById('modalMask');
  const modalContent = document.getElementById('modalContent');
  const btnBack = document.getElementById('btnBack');
  const btnRestart = document.getElementById('btnRestart');

  let state = {
    grid: [],
    gridSize: 8,
    elementEmojis: {},
    level: null,
    score: 0,
    movesLeft: 0,
    timeLeft: 0,
    timerInterval: null,
    startTime: 0,
    selectedCell: null,
    isAnimating: false,
    gameOver: false,
    items: [],
    selectedItem: null,
    gameSaved: false
  };

  function showLoading(show) {
    if (loadingMask) loadingMask.classList.toggle('hidden', !show);
  }

  function getCellEl(row, col) {
    return gameBoard.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
  }

  function renderBoard() {
    if (!state.grid || state.grid.length === 0) return;

    gameBoard.style.gridTemplateColumns = `repeat(${state.gridSize}, 1fr)`;
    gameBoard.style.gridTemplateRows = `repeat(${state.gridSize}, 1fr)`;

    let html = '';
    for (let row = 0; row < state.gridSize; row++) {
      for (let col = 0; col < state.gridSize; col++) {
        const cell = state.grid[row][col];
        if (cell) {
          html += `
            <div class="cell ${cell.type}" data-row="${row}" data-col="${col}" data-type="${cell.type}" data-id="${cell.id}">
              <span class="element">${state.elementEmojis[cell.type] || cell.type}</span>
            </div>
          `;
        } else {
          html += `<div class="cell" data-row="${row}" data-col="${col}"></div>`;
        }
      }
    }
    gameBoard.innerHTML = html;
    attachCellEvents();
  }

  function updateStats() {
    if (scoreDisplay) scoreDisplay.textContent = state.score;
    if (movesDisplay) movesDisplay.textContent = state.movesLeft;
    if (timeDisplay) timeDisplay.textContent = state.timeLeft + 's';

    if (state.level) {
      const target = state.level.targetScore;
      const progress = Math.min(100, (state.score / target) * 100);
      if (progressFill) progressFill.style.width = progress + '%';
      if (progressText) progressText.textContent = `${state.score} / ${target}`;
    }

    if (state.level && state.level.moves > 0 && state.movesLeft <= 5) {
      movesCard?.classList.add('warning');
    } else {
      movesCard?.classList.remove('warning');
    }

    if (state.level && state.level.timeLimit > 0 && state.timeLeft <= 10) {
      timeCard?.classList.add('warning');
    } else {
      timeCard?.classList.remove('warning');
    }
  }

  function renderItems() {
    if (!itemsList || !state.items || state.items.length === 0) return;

    itemsList.innerHTML = state.items.map(item => {
      const isActive = state.selectedItem === item.id;
      const isDisabled = item.count <= 0;
      return `
        <div class="item-btn ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''}" 
             data-item-id="${item.id}" 
             title="${item.description}">
          <div class="item-count">${item.count}</div>
          <div class="item-icon">${item.icon}</div>
          <div class="item-name">${item.name}</div>
        </div>
      `;
    }).join('');

    itemsList.querySelectorAll('.item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.isAnimating || state.gameOver) return;
        const itemId = btn.dataset.itemId;
        const item = state.items.find(i => i.id === itemId);
        if (!item || item.count <= 0) return;
        selectItem(itemId);
      });
    });
  }

  function updateItemCounts(newItems) {
    state.items = newItems;
    renderItems();
  }

  function selectItem(itemId) {
    if (state.selectedItem === itemId) {
      state.selectedItem = null;
      renderItems();
      GameAnimation.hideItemTargetHint(Array.from(gameBoard.querySelectorAll('.cell')));
      return;
    }

    state.selectedItem = itemId;
    state.selectedCell = null;
    clearSelection();
    renderItems();

    if (itemId === 'shuffle') {
      useShuffleItem();
      return;
    }

    if (itemId === 'color_clear') {
      showToast('点击任意元素将消除所有同色元素');
    } else if (itemId === 'bomb') {
      showToast('点击目标位置，将消除3x3范围');
    } else if (itemId === 'row_clear') {
      showToast('点击任意位置，消除该行');
    } else if (itemId === 'col_clear') {
      showToast('点击任意位置，消除该列');
    }
  }

  function showToast(message) {
    const existing = document.querySelector('.toast-message');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.style.cssText = `
      position: fixed;
      top: 80px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.8);
      color: #fff;
      padding: 10px 20px;
      border-radius: 20px;
      font-size: 13px;
      z-index: 2000;
      animation: fade-in 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }

  function clearSelection() {
    if (state.selectedCell) {
      const cellEl = getCellEl(state.selectedCell.row, state.selectedCell.col);
      if (cellEl) cellEl.classList.remove('selected');
      state.selectedCell = null;
    }
  }

  function attachCellEvents() {
    gameBoard.querySelectorAll('.cell').forEach(cell => {
      cell.addEventListener('click', handleCellClick);
      attachTouchEvents(cell);
    });
  }

  function attachTouchEvents(cell) {
    let startX, startY, startRow, startCol;
    let moved = false;

    cell.addEventListener('touchstart', (e) => {
      if (state.isAnimating || state.gameOver) return;
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startRow = parseInt(cell.dataset.row);
      startCol = parseInt(cell.dataset.col);
      moved = false;
    }, { passive: true });

    cell.addEventListener('touchmove', (e) => {
      if (state.isAnimating || state.gameOver || startX === undefined) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) > 20 || Math.abs(dy) > 20) {
        moved = true;
      }
    }, { passive: true });

    cell.addEventListener('touchend', (e) => {
      if (state.isAnimating || state.gameOver || !moved) return;
      e.preventDefault();
      
      const changedTouch = e.changedTouches[0];
      const dx = changedTouch.clientX - startX;
      const dy = changedTouch.clientY - startY;

      let targetRow = startRow;
      let targetCol = startCol;

      if (Math.abs(dx) > Math.abs(dy)) {
        targetCol = dx > 0 ? startCol + 1 : startCol - 1;
      } else {
        targetRow = dy > 0 ? startRow + 1 : startRow - 1;
      }

      if (targetRow >= 0 && targetRow < state.gridSize &&
          targetCol >= 0 && targetCol < state.gridSize) {
        handleSwapAction(startRow, startCol, targetRow, targetCol);
      }
    });
  }

  function handleCellClick(e) {
    if (state.isAnimating || state.gameOver) return;

    const cell = e.currentTarget;
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);

    if (state.selectedItem) {
      handleItemUse(row, col);
      return;
    }

    if (!state.selectedCell) {
      state.selectedCell = { row, col };
      cell.classList.add('selected');
      return;
    }

    const isAdjacent = (
      (Math.abs(state.selectedCell.row - row) === 1 && state.selectedCell.col === col) ||
      (Math.abs(state.selectedCell.col - col) === 1 && state.selectedCell.row === row)
    );

    if (!isAdjacent) {
      clearSelection();
      state.selectedCell = { row, col };
      cell.classList.add('selected');
      return;
    }

    const prevSelected = { ...state.selectedCell };
    clearSelection();
    handleSwapAction(prevSelected.row, prevSelected.col, row, col);
  }

  async function handleSwapAction(r1, c1, r2, c2) {
    if (state.isAnimating || state.gameOver) return;
    state.isAnimating = true;

    const cell1El = getCellEl(r1, c1);
    const cell2El = getCellEl(r2, c2);

    if (cell1El && cell2El) {
      await GameAnimation.animateSwap(cell1El, cell2El);
    }

    try {
      const result = await GameAPI.swapCells({
        grid: state.grid,
        cell1: { row: r1, col: c1 },
        cell2: { row: r2, col: c2 },
        currentScore: state.score,
        levelId: levelId,
        movesLeft: state.movesLeft,
        timeLeft: state.timeLeft
      });

      if (!result.success) {
        if (cell1El && cell2El) {
          await GameAnimation.animateSwapBack(cell1El, cell2El);
        }
        GameAnimation.shakeCell(cell1El);
        state.isAnimating = false;
        return;
      }

      if (!result.valid || !result.matched) {
        if (cell1El && cell2El) {
          await GameAnimation.animateSwapBack(cell1El, cell2El);
        }
        if (!result.valid) {
          GameAnimation.shakeCell(cell1El);
        }
        state.isAnimating = false;
        return;
      }

      await processMatchResult(result);

    } catch (err) {
      console.error('交换处理出错:', err);
      state.isAnimating = false;
    }
  }

  async function processMatchResult(result) {
    const matchData = result.result;
    state.grid = matchData.newGrid;
    state.score = result.totalScore;
    state.movesLeft = result.movesLeft;

    GameAnimation.flashBoard(flashOverlay);
    
    if (matchData.comboCount >= 2) {
      GameAnimation.showCombo(comboTextEl, matchData.comboCount);
    }

    for (let cascadeIdx = 0; cascadeIdx < matchData.allMatchedCells.length; cascadeIdx = -1) {
      break;
    }

    const cellsByCascade = {};
    matchData.allMatchedCells.forEach(cell => {
      const level = cell.cascadeLevel || 0;
      if (!cellsByCascade[level]) cellsByCascade[level] = [];
      cellsByCascade[level].push(cell);
    });

    const cascadeLevels = Object.keys(cellsByCascade).map(Number).sort((a, b) => a - b);

    for (const level of cascadeLevels) {
      const matchedCells = cellsByCascade[level];
      const cellEls = [];
      let totalGroupScore = 0;

      matchedCells.forEach(mc => {
        const cellEl = getCellEl(mc.row, mc.col);
        if (cellEl) cellEls.push(cellEl);
      });

      if (cellEls.length > 0) {
        const firstRect = cellEls[0].getBoundingClientRect();
        const midRect = cellEls[Math.floor(cellEls.length / 2)].getBoundingClientRect();
        const centerX = midRect.left + midRect.width / 2;
        const centerY = midRect.top + midRect.height / 2;

        const groupScore = Math.floor(matchData.score / (cascadeLevels.length) || 0);
        GameAnimation.createScorePopup(boardWrapper, centerX, centerY, matchedCells.length * 10);

        await GameAnimation.animateMatch(cellEls, boardWrapper);
      }

      const dropInfo = matchData.allDropInfo[level]?.dropInfo || [];
      renderBoard();
      if (dropInfo.length > 0) {
        await GameAnimation.animateDrop(dropInfo, state.grid, getCellEl);
      }
    }

    renderBoard();
    updateStats();

    state.isAnimating = false;
    checkGameStatus(result);
  }

  async function handleItemUse(row, col) {
    const itemId = state.selectedItem;
    if (!itemId) return;

    state.isAnimating = true;
    const cellEl = getCellEl(row, col);
    const cellData = state.grid[row][col];
    const params = {};

    if (itemId === 'bomb') {
      params.row = row;
      params.col = col;
    } else if (itemId === 'row_clear') {
      params.row = row;
    } else if (itemId === 'col_clear') {
      params.col = col;
    } else if (itemId === 'color_clear') {
      if (!cellData) {
        state.isAnimating = false;
        return;
      }
      params.colorType = cellData.type;
    }

    const targetCells = [];
    const gridSize = state.gridSize;

    if (itemId === 'bomb') {
      for (let r = row - 1; r <= row + 1; r++) {
        for (let c = col - 1; c <= col + 1; c++) {
          if (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
            const el = getCellEl(r, c);
            if (el) targetCells.push(el);
          }
        }
      }
    } else if (itemId === 'row_clear') {
      for (let c = 0; c < gridSize; c++) {
        const el = getCellEl(row, c);
        if (el) targetCells.push(el);
      }
    } else if (itemId === 'col_clear') {
      for (let r = 0; r < gridSize; r++) {
        const el = getCellEl(r, col);
        if (el) targetCells.push(el);
      }
    } else if (itemId === 'color_clear' && cellData) {
      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          if (state.grid[r][c]?.type === cellData.type) {
            const el = getCellEl(r, c);
            if (el) targetCells.push(el);
          }
        }
      }
    }

    GameAnimation.showItemTargetHint(targetCells);
    GameAnimation.flashBoard(flashOverlay);

    try {
      const result = await ItemsAPI.useItem({
        itemId,
        grid: state.grid,
        levelId,
        params,
        currentScore: state.score,
        movesLeft: state.movesLeft,
        timeLeft: state.timeLeft
      });

      GameAnimation.hideItemTargetHint(targetCells);
      state.selectedItem = null;

      if (!result.success) {
        showToast(result.message || '道具使用失败');
        renderItems();
        state.isAnimating = false;
        return;
      }

      if (result.remainingItems) {
        updateItemCounts(result.remainingItems);
      }

      const itemResult = result.result;
      state.grid = itemResult.newGrid;
      state.score = result.totalScore;

      await GameAnimation.animateMatch(targetCells, boardWrapper);

      const dropInfo = itemResult.dropInfo || [];
      renderBoard();
      if (dropInfo.length > 0) {
        await GameAnimation.animateDrop(dropInfo, state.grid, getCellEl);
      }

      renderBoard();
      updateStats();
      renderItems();

      state.isAnimating = false;
      checkGameStatus(result);

    } catch (err) {
      console.error('道具使用出错:', err);
      GameAnimation.hideItemTargetHint(targetCells);
      state.selectedItem = null;
      renderItems();
      state.isAnimating = false;
    }
  }

  async function useShuffleItem() {
    state.isAnimating = true;

    try {
      const result = await ItemsAPI.useItem({
        itemId: 'shuffle',
        grid: state.grid,
        levelId,
        params: {},
        currentScore: state.score,
        movesLeft: state.movesLeft,
        timeLeft: state.timeLeft
      });

      state.selectedItem = null;

      if (!result.success) {
        showToast(result.message || '重排失败');
        renderItems();
        state.isAnimating = false;
        return;
      }

      if (result.remainingItems) {
        updateItemCounts(result.remainingItems);
      }

      GameAnimation.flashBoard(flashOverlay);
      
      gameBoard.querySelectorAll('.cell').forEach(cell => {
        cell.animate([
          { transform: 'rotate(0deg) scale(1)', opacity: 1 },
          { transform: 'rotate(180deg) scale(0)', opacity: 0 },
          { transform: 'rotate(360deg) scale(1)', opacity: 1 }
        ], { duration: 500, easing: 'ease-in-out' });
      });

      setTimeout(() => {
        state.grid = result.result.newGrid;
        renderBoard();
        updateStats();
        renderItems();
        state.isAnimating = false;
        checkGameStatus(result);
      }, 500);

    } catch (err) {
      console.error('重排失败:', err);
      state.selectedItem = null;
      renderItems();
      state.isAnimating = false;
    }
  }

  function checkGameStatus(result) {
    if (state.gameOver) return;

    if (result.gameStatus === 'won') {
      state.gameOver = true;
      stopTimer();
      saveGameResult(true, result.stars);
      setTimeout(() => showWinModal(result.stars), 400);
      return;
    }

    if (result.gameStatus === 'lost') {
      state.gameOver = true;
      stopTimer();
      saveGameResult(false, 0);
      setTimeout(() => showLoseModal(), 400);
      return;
    }

    if (!result.hasValidMoves && state.level && state.level.moves > 0 && state.movesLeft > 0) {
      showToast('无可消除组合，自动重排...');
      setTimeout(() => autoShuffle(), 800);
    }
  }

  async function autoShuffle() {
    if (state.isAnimating || state.gameOver) return;
    await useShuffleItem();
  }

  async function saveGameResult(won, stars) {
    if (state.gameSaved) return;
    state.gameSaved = true;

    const movesUsed = state.level?.moves ? (state.level.moves - state.movesLeft) : 0;
    const timeUsed = state.level?.timeLimit ? (state.level.timeLimit - state.timeLeft) : Math.floor((Date.now() - state.startTime) / 1000);

    try {
      await RecordsAPI.saveRecord({
        levelId,
        score: state.score,
        movesUsed,
        timeUsed,
        stars
      });
    } catch (err) {
      console.error('保存记录失败:', err);
    }
  }

  function showWinModal(stars) {
    const target = state.level?.targetScore || 0;
    const starCount = stars || 0;

    const modalHtml = `
      <div class="modal-icon">🎉</div>
      <div class="modal-title success">闯关成功!</div>
      <div class="modal-message">太棒了！恭喜通过第 ${levelId} 关</div>
      <div class="modal-stars">
        <span class="star ${starCount >= 1 ? 'earned' : ''}">⭐</span>
        <span class="star ${starCount >= 2 ? 'earned' : ''}">⭐</span>
        <span class="star ${starCount >= 3 ? 'earned' : ''}">⭐</span>
      </div>
      <div class="modal-score">
        <div class="modal-score-row">
          <span class="label">关卡目标</span>
          <span class="value">${target} 分</span>
        </div>
        <div class="modal-score-row">
          <span class="label">本次得分</span>
          <span class="value" style="color:#2ed573">${state.score} 分</span>
        </div>
        ${state.level?.moves ? `
        <div class="modal-score-row">
          <span class="label">剩余步数</span>
          <span class="value">${state.movesLeft} 步</span>
        </div>` : ''}
        ${state.level?.timeLimit ? `
        <div class="modal-score-row">
          <span class="label">剩余时间</span>
          <span class="value">${state.timeLeft} 秒</span>
        </div>` : ''}
      </div>
      <div class="modal-buttons">
        <button class="modal-btn modal-btn-secondary" onclick="window.location.href='index.html'">
          🏠 返回
        </button>
        ${levelId < 10 ? `
        <button class="modal-btn modal-btn-success" onclick="window.location.href='game.html?level=${levelId + 1}'">
          下一关 ▶
        </button>` : `
        <button class="modal-btn modal-btn-success" onclick="window.location.href='index.html'">
          🏆 全部通关
        </button>`}
      </div>
    `;

    modalContent.innerHTML = modalHtml;
    modalMask.classList.remove('hidden');
  }

  function showLoseModal() {
    const target = state.level?.targetScore || 0;
    const reason = state.level?.moves 
      ? '步数已用完' 
      : '时间已用完';

    const modalHtml = `
      <div class="modal-icon">😢</div>
      <div class="modal-title failure">挑战失败</div>
      <div class="modal-message">${reason}，再接再厉！</div>
      <div class="modal-score">
        <div class="modal-score-row">
          <span class="label">关卡目标</span>
          <span class="value">${target} 分</span>
        </div>
        <div class="modal-score-row">
          <span class="label">本次得分</span>
          <span class="value" style="color:#ff4757">${state.score} 分</span>
        </div>
        <div class="modal-score-row">
          <span class="label">差距</span>
          <span class="value" style="color:#ff6348">${Math.max(0, target - state.score)} 分</span>
        </div>
      </div>
      <div class="modal-buttons">
        <button class="modal-btn modal-btn-secondary" onclick="window.location.href='index.html'">
          🏠 返回
        </button>
        <button class="modal-btn modal-btn-primary" onclick="window.location.href='game.html?level=${levelId}'">
          🔄 再来一次
        </button>
      </div>
    `;

    modalContent.innerHTML = modalHtml;
    modalMask.classList.remove('hidden');
  }

  function startTimer() {
    if (!state.level || state.level.timeLimit <= 0) return;

    state.timerInterval = setInterval(() => {
      if (state.gameOver || state.isAnimating) return;
      
      state.timeLeft--;
      updateStats();

      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        stopTimer();
        validateTimeUp();
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  async function validateTimeUp() {
    if (state.gameOver) return;
    state.isAnimating = true;

    try {
      const result = await GameAPI.validateGame({
        levelId,
        score: state.score,
        movesLeft: state.movesLeft,
        timeLeft: 0
      });

      if (result.success) {
        if (result.gameStatus === 'won') {
          state.gameOver = true;
          saveGameResult(true, result.stars);
          setTimeout(() => showWinModal(result.stars), 300);
        } else {
          state.gameOver = true;
          saveGameResult(false, 0);
          setTimeout(() => showLoseModal(), 300);
        }
      }
    } catch (err) {
      console.error('校验失败:', err);
      state.gameOver = true;
      saveGameResult(false, 0);
      setTimeout(() => showLoseModal(), 300);
    }

    state.isAnimating = false;
  }

  async function loadItems() {
    try {
      const result = await ItemsAPI.getItems();
      if (result.success) {
        state.items = result.items;
        renderItems();
      }
    } catch (err) {
      console.error('加载道具失败:', err);
    }
  }

  async function initGame() {
    showLoading(true);

    try {
      const initResult = await GameAPI.initGame(levelId);
      
      if (!initResult.success) {
        alert(initResult.message || '游戏初始化失败');
        window.location.href = 'index.html';
        return;
      }

      state.grid = initResult.grid;
      state.gridSize = initResult.level.gridSize;
      state.elementEmojis = initResult.elementEmojis;
      state.level = initResult.level;
      state.score = 0;
      state.movesLeft = initResult.level.moves || 0;
      state.timeLeft = initResult.level.timeLimit || 0;
      state.startTime = Date.now();
      state.gameOver = false;
      state.gameSaved = false;

      if (levelNameEl) levelNameEl.textContent = `第${levelId}关 ${state.level.name}`;
      if (levelTargetEl) {
        levelTargetEl.textContent = state.level.moves > 0
          ? `目标: ${state.level.targetScore}分 · ${state.level.moves}步`
          : `目标: ${state.level.targetScore}分 · ${state.level.timeLimit}秒`;
      }

      if (state.level.moves > 0) {
        movesCard?.classList.remove('hidden');
        timeCard?.classList.add('hidden');
      } else {
        movesCard?.classList.add('hidden');
        timeCard?.classList.remove('hidden');
      }

      renderBoard();
      updateStats();
      await loadItems();

      if (state.level.timeLimit > 0) {
        startTimer();
      }

    } catch (err) {
      console.error('初始化失败:', err);
      alert('游戏初始化失败，请检查后端服务是否启动');
    } finally {
      showLoading(false);
    }
  }

  btnBack?.addEventListener('click', () => {
    if (state.timerInterval) stopTimer();
    window.location.href = 'index.html';
  });

  btnRestart?.addEventListener('click', () => {
    if (confirm('确定重新开始吗？当前进度将丢失')) {
      if (state.timerInterval) stopTimer();
      window.location.reload();
    }
  });

  modalMask?.addEventListener('click', (e) => {
    if (e.target === modalMask) {
    }
  });

  window.addEventListener('beforeunload', () => {
    if (state.timerInterval) stopTimer();
  });

  initGame();
})();
