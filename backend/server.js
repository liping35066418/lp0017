const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const levelsRouter = require('./routes/levels');
const gameRouter = require('./routes/game');
const itemsRouter = require('./routes/items');
const recordsRouter = require('./routes/records');

const app = express();
const PORT = 9617;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleString()}] ${req.method} ${req.url}`);
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    message: '三消游戏后端服务运行中'
  });
});

app.use('/api/levels', levelsRouter);
app.use('/api/game', gameRouter);
app.use('/api/items', itemsRouter);
app.use('/api/records', recordsRouter);

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在: ' + req.url
  });
});

app.listen(PORT, () => {
  console.log('');
  console.log('========================================');
  console.log('   🎮 三消游戏后端服务已启动');
  console.log(`   🚀 运行端口: ${PORT}`);
  console.log(`   📡 健康检查: http://localhost:${PORT}/api/health`);
  console.log('========================================');
  console.log('');
});

module.exports = app;
