const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getDataFilePath(filename) {
  ensureDataDir();
  return path.join(DATA_DIR, filename);
}

function readData(filename, defaultValue) {
  const filePath = getDataFilePath(filename);
  try {
    if (!fs.existsSync(filePath)) {
      writeData(filename, defaultValue);
      return defaultValue;
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    console.error(`读取数据文件 ${filename} 失败:`, err);
    return defaultValue;
  }
}

function writeData(filename, data) {
  const filePath = getDataFilePath(filename);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error(`写入数据文件 ${filename} 失败:`, err);
    return false;
  }
}

module.exports = {
  readData,
  writeData
};
