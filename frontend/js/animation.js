const GameAnimation = (function() {
  const COLORS = {
    red: '#ef5350',
    blue: '#42a5f5',
    green: '#66bb6a',
    yellow: '#ffca28',
    purple: '#ab47bc',
    orange: '#ffa726'
  };

  function createParticles(boardWrapper, x, y, color, count = 8) {
    const boardRect = boardWrapper.getBoundingClientRect();
    const particleColor = COLORS[color] || color || '#ffeb3b';

    for (let i = 0; i < count; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';
      particle.style.backgroundColor = particleColor;
      particle.style.left = (x - boardRect.left) + 'px';
      particle.style.top = (y - boardRect.top) + 'px';
      particle.style.boxShadow = `0 0 6px ${particleColor}`;
      boardWrapper.appendChild(particle);

      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const distance = 40 + Math.random() * 40;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;

      particle.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0)`, opacity: 0 }
      ], {
        duration: 600 + Math.random() * 200,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)'
      }).onfinish = () => particle.remove();
    }
  }

  function createScorePopup(boardWrapper, x, y, score) {
    const boardRect = boardWrapper.getBoundingClientRect();
    const popup = document.createElement('div');
    popup.className = 'score-popup';
    popup.textContent = `+${score}`;
    popup.style.left = (x - boardRect.left - 20) + 'px';
    popup.style.top = (y - boardRect.top - 10) + 'px';
    boardWrapper.appendChild(popup);

    setTimeout(() => popup.remove(), 1000);
  }

  function showCombo(comboTextEl, comboCount) {
    if (comboCount < 2) return;
    
    let text = '';
    if (comboCount >= 5) {
      text = `🔥 超神 x${comboCount}! 🔥`;
    } else if (comboCount >= 4) {
      text = `⚡ 完美 x${comboCount}! ⚡`;
    } else if (comboCount >= 3) {
      text = `✨ 精彩 x${comboCount}! ✨`;
    } else {
      text = `连击 x${comboCount}!`;
    }

    comboTextEl.textContent = text;
    comboTextEl.classList.add('show');
    comboTextEl.animate([
      { transform: 'scale(0.8)' },
      { transform: 'scale(1.2)' },
      { transform: 'scale(1)' }
    ], { duration: 300, easing: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)' });

    setTimeout(() => {
      comboTextEl.classList.remove('show');
    }, 1500);
  }

  function flashBoard(flashOverlay) {
    flashOverlay.classList.remove('active');
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add('active');
  }

  function animateSwap(cell1, cell2) {
    return new Promise(resolve => {
      cell1.classList.add('swapping');
      cell2.classList.add('swapping');

      const rect1 = cell1.getBoundingClientRect();
      const rect2 = cell2.getBoundingClientRect();

      const dx1 = rect2.left - rect1.left;
      const dy1 = rect2.top - rect1.top;
      const dx2 = -dx1;
      const dy2 = -dy1;

      cell1.style.transform = `translate(${dx1}px, ${dy1}px)`;
      cell2.style.transform = `translate(${dx2}px, ${dy2}px)`;

      setTimeout(() => {
        cell1.style.transform = '';
        cell2.style.transform = '';
        cell1.classList.remove('swapping');
        cell2.classList.remove('swapping');
        resolve();
      }, 260);
    });
  }

  function animateSwapBack(cell1, cell2) {
    return new Promise(resolve => {
      cell1.classList.add('swapping');
      cell2.classList.add('swapping');

      const rect1 = cell1.getBoundingClientRect();
      const rect2 = cell2.getBoundingClientRect();

      const dx1 = rect2.left - rect1.left;
      const dy1 = rect2.top - rect1.top;
      const dx2 = -dx1;
      const dy2 = -dy1;

      cell1.style.transform = `translate(${dx1}px, ${dy1}px)`;
      cell2.style.transform = `translate(${dx2}px, ${dy2}px)`;

      setTimeout(() => {
        cell1.style.transform = '';
        cell2.style.transform = '';
        cell1.classList.remove('swapping');
        cell2.classList.remove('swapping');
        resolve();
      }, 260);
    });
  }

  function animateMatch(cells, boardWrapper) {
    return new Promise(resolve => {
      let completed = 0;
      const total = cells.length;

      cells.forEach(cell => {
        cell.classList.add('matched');
        const rect = cell.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const type = cell.dataset.type;
        createParticles(boardWrapper, centerX, centerY, type, 6);

        cell.addEventListener('animationend', function handler() {
          cell.removeEventListener('animationend', handler);
          completed++;
          if (completed === total) {
            setTimeout(resolve, 50);
          }
        }, { once: true });
      });

      setTimeout(() => {
        if (completed < total) resolve();
      }, 600);
    });
  }

  function animateDrop(dropInfo, grid, getCellFn) {
    return new Promise(resolve => {
      if (!dropInfo || dropInfo.length === 0) {
        resolve();
        return;
      }

      const cellsToAnimate = [];
      const cellSize = getCellFn(0, 0) ? getCellFn(0, 0).offsetWidth : 0;

      dropInfo.forEach(info => {
        const cell = getCellFn(info.toRow, info.col);
        if (cell) {
          const distance = info.toRow - info.fromRow;
          if (distance > 0) {
            cell.classList.add('dropping');
            cell.style.transform = `translateY(-${distance * (cellSize + 4)}px)`;
            cellsToAnimate.push({ cell, distance, cellSize });
          }
        }
      });

      setTimeout(() => {
        cellsToAnimate.forEach(({ cell }) => {
          cell.style.transform = '';
        });

        const maxDrop = Math.max(...cellsToAnimate.map(c => c.distance), 0);
        setTimeout(() => {
          cellsToAnimate.forEach(({ cell }) => {
            cell.classList.remove('dropping');
          });
          resolve();
        }, 300 + maxDrop * 30);
      }, 30);
    });
  }

  function showItemTargetHint(cells) {
    cells.forEach(cell => {
      if (cell) cell.classList.add('item-target');
    });
  }

  function hideItemTargetHint(cells) {
    cells.forEach(cell => {
      if (cell) cell.classList.remove('item-target');
    });
  }

  function shakeCell(cell) {
    cell.animate([
      { transform: 'translateX(0) rotate(0deg)' },
      { transform: 'translateX(-4px) rotate(-3deg)' },
      { transform: 'translateX(4px) rotate(3deg)' },
      { transform: 'translateX(-2px) rotate(-1deg)' },
      { transform: 'translateX(0) rotate(0deg)' }
    ], {
      duration: 350,
      easing: 'ease-in-out'
    });
  }

  return {
    createParticles,
    createScorePopup,
    showCombo,
    flashBoard,
    animateSwap,
    animateSwapBack,
    animateMatch,
    animateDrop,
    showItemTargetHint,
    hideItemTargetHint,
    shakeCell,
    COLORS
  };
})();
