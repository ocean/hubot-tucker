const fs = require('fs');
const path = require('path');

module.exports = function(robot, scripts) {
  const scriptsPath = path.resolve(__dirname, 'src');
  const files = fs.readdirSync(scriptsPath)
    .filter((file) => scripts == null || scripts.includes('*') || scripts.includes(file));

  // loadFile is synchronous in older Hubot versions and async in newer ones.
  return Promise.all(files.map((file) => robot.loadFile(scriptsPath, file)));
};
