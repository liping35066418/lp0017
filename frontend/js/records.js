(function() {
  const loadingMask = document.getElementById('loadingMask');
  const statsGrid = document.getElementById('statsGrid');
  const recordsList = document.getElementById('recordsList');
  const statGamesEl = document.getElementById('statGames');
  const statScoreEl = document.getElementById('statScore');
  const statStarsEl = document.getElementById('statStars');
  const statHighestEl = document.getElementById('statHighest');

  function showLoading(show) {
    if (loadingMask) {
      loadingMask.classList.toggle('hidden', !show);
    }
  }

  function formatTime(timestamp) {
    const date = new Date(timestamp);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${month}/${day} ${hours}:${minutes}`;
  }

  function renderStars(stars) {
    let html = '<div class="record-stars">';
    for (let i = 1; i <= 3; i++) {
      html += `<span>${i <= stars ? '⭐' : '☆'}</span>`;
    }
    html += '</div>';
    return html;
  }

  function renderStats(stats) {
    if (!stats) return;
    if (statGamesEl) statGamesEl.textContent = stats.totalGames || 0;
    if (statScoreEl) statScoreEl.textContent = stats.totalScore || 0;
    if (statStarsEl) statStarsEl.textContent = stats.avgStars || 0;
    if (statHighestEl) statHighestEl.textContent = stats.highestScore || 0;
  }

  function renderRecords(records) {
    if (!records || records.length === 0) {
      recordsList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📜</div><div class="empty-state-text">暂无通关记录，快去挑战吧！</div></div>';
      return;
    }

    recordsList.innerHTML = records.map(record => {
      const metaParts = [];
      if (record.movesUsed !== undefined && record.movesUsed > 0) {
        metaParts.push(`${record.movesUsed}步`);
      }
      if (record.timeUsed !== undefined && record.timeUsed > 0) {
        metaParts.push(`${record.timeUsed}秒`);
      }
      metaParts.push(formatTime(record.timestamp));
      const meta = metaParts.join(' · ');

      return `
        <div class="record-item">
          <div class="record-level">${record.levelId}</div>
          <div class="record-info">
            <div class="record-score">${record.score} 分</div>
            <div class="record-meta">${meta}</div>
          </div>
          ${renderStars(record.stars || 0)}
        </div>
      `;
    }).join('');
  }

  async function loadRecords() {
    showLoading(true);
    try {
      const [recordsResult, statsResult] = await Promise.all([
        RecordsAPI.getRecords(null, 50),
        RecordsAPI.getStats()
      ]);

      if (statsResult.success) {
        renderStats(statsResult.stats);
      }

      if (recordsResult.success) {
        renderRecords(recordsResult.records);
      } else {
        recordsList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div class="empty-state-text">加载失败: ' + (recordsResult.message || '未知错误') + '</div></div>';
      }
    } catch (err) {
      console.error('加载战绩失败:', err);
      recordsList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><div class="empty-state-text">加载失败，请检查后端服务</div></div>';
    } finally {
      showLoading(false);
    }
  }

  loadRecords();
})();
