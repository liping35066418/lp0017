(function() {
  const loadingMask = document.getElementById('loadingMask');
  const levelsGrid = document.getElementById('levelsGrid');
  const totalStarsEl = document.getElementById('totalStars');
  const clearedLevelsEl = document.getElementById('clearedLevels');
  const unlockedLevelsEl = document.getElementById('unlockedLevels');

  function showLoading(show) {
    if (loadingMask) {
      loadingMask.classList.toggle('hidden', !show);
    }
  }

  function renderStars(stars) {
    let html = '<div class="stars-row">';
    for (let i = 1; i <= 3; i++) {
      html += `<span class="star ${i <= stars ? 'earned' : ''}">⭐</span>`;
    }
    html += '</div>';
    return html;
  }

  function renderLevelCard(level) {
    const isLocked = !level.unlocked;
    const infoText = level.moves > 0 
      ? `步数: ${level.moves} | 目标: ${level.targetScore}` 
      : `时间: ${level.timeLimit}s | 目标: ${level.targetScore}`;

    let html = `
      <div class="level-card ${isLocked ? 'locked' : ''}" data-level-id="${level.id}">
        <div class="level-number">${level.id}</div>
        <div class="level-name">${level.name}</div>
        <div class="level-info-text">${infoText}</div>
        ${renderStars(level.stars || 0)}
        ${level.bestScore > 0 ? `<div class="level-best">最佳: ${level.bestScore}</div>` : ''}
        ${isLocked ? '<div class="lock-overlay">🔒</div>' : ''}
      </div>
    `;
    return html;
  }

  function renderLevels(levels) {
    if (!levels || levels.length === 0) {
      levelsGrid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🎮</div><div class="empty-state-text">暂无关卡数据</div></div>';
      return;
    }

    levelsGrid.innerHTML = levels.map(level => renderLevelCard(level)).join('');

    levelsGrid.querySelectorAll('.level-card').forEach(card => {
      card.addEventListener('click', () => {
        const levelId = card.dataset.levelId;
        const isLocked = card.classList.contains('locked');
        if (isLocked) {
          card.animate([
            { transform: 'translateX(0)' },
            { transform: 'translateX(-10px)' },
            { transform: 'translateX(10px)' },
            { transform: 'translateX(0)' }
          ], { duration: 300 });
          return;
        }
        window.location.href = `game.html?level=${levelId}`;
      });
    });
  }

  function updateStats(levels) {
    let totalStars = 0;
    let clearedCount = 0;
    let unlockedCount = 0;

    levels.forEach(level => {
      totalStars += level.stars || 0;
      if ((level.stars || 0) >= 1) clearedCount++;
      if (level.unlocked) unlockedCount++;
    });

    if (totalStarsEl) totalStarsEl.textContent = totalStars;
    if (clearedLevelsEl) clearedLevelsEl.textContent = clearedCount;
    if (unlockedLevelsEl) unlockedLevelsEl.textContent = `${unlockedCount}/${levels.length}`;
  }

  async function loadLevels() {
    showLoading(true);
    try {
      const result = await LevelsAPI.getAllLevels();
      if (result.success) {
        renderLevels(result.levels);
        updateStats(result.levels);
      } else {
        levelsGrid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div class="empty-state-text">加载失败: ' + (result.message || '未知错误') + '</div></div>';
      }
    } catch (err) {
      console.error('加载关卡失败:', err);
      levelsGrid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div class="empty-state-text">加载失败，请检查后端服务</div></div>';
    } finally {
      showLoading(false);
    }
  }

  loadLevels();
})();
