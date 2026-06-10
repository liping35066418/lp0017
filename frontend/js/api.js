const API_BASE = 'http://localhost:9617/api';

async function apiRequest(url, options = {}) {
  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  const finalOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...(options.headers || {})
    }
  };
  
  if (options.body && typeof options.body !== 'string') {
    finalOptions.body = JSON.stringify(options.body);
  }
  
  try {
    const response = await fetch(fullUrl, finalOptions);
    const data = await response.json();
    return data;
  } catch (err) {
    console.error('API请求失败:', fullUrl, err);
    return {
      success: false,
      message: '网络请求失败，请检查后端服务是否启动'
    };
  }
}

const GameAPI = {
  async initGame(levelId) {
    return apiRequest(`/game/init/${levelId}`, {
      method: 'POST'
    });
  },

  async swapCells(params) {
    return apiRequest('/game/swap', {
      method: 'POST',
      body: params
    });
  },

  async validateGame(params) {
    return apiRequest('/game/validate', {
      method: 'POST',
      body: params
    });
  }
};

const LevelsAPI = {
  async getAllLevels() {
    return apiRequest('/levels');
  },

  async getLevel(id) {
    return apiRequest(`/levels/${id}`);
  },

  async saveProgress(levelId, score) {
    return apiRequest('/levels/progress', {
      method: 'POST',
      body: { levelId, score }
    });
  },

  async getProgress() {
    return apiRequest('/levels/progress/info');
  },

  async unlockNextLevel(levelId) {
    return apiRequest('/levels/unlock-next', {
      method: 'POST',
      body: { levelId }
    });
  }
};

const ItemsAPI = {
  async getItems() {
    return apiRequest('/items');
  },

  async useItem(params) {
    return apiRequest('/items/use', {
      method: 'POST',
      body: params
    });
  }
};

const RecordsAPI = {
  async getRecords(levelId = null, limit = 100) {
    const query = new URLSearchParams();
    if (levelId) query.append('levelId', levelId);
    if (limit) query.append('limit', limit);
    const queryStr = query.toString();
    return apiRequest(`/records${queryStr ? '?' + queryStr : ''}`);
  },

  async getStats() {
    return apiRequest('/records/stats');
  },

  async saveRecord(params) {
    return apiRequest('/records', {
      method: 'POST',
      body: params
    });
  },

  async clearRecords() {
    return apiRequest('/records', {
      method: 'DELETE'
    });
  }
};
