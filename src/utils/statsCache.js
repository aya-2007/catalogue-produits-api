const NodeCache = require('node-cache');

const statsCache = new NodeCache({
  stdTTL: 60,
  checkperiod: 30,
  maxKeys: 300
});

let version = 0;

exports.get = (key) => statsCache.get(key);

exports.getVersion = () => version;

exports.set = (key, data, currentVersion) => {
  if (currentVersion === version) {
    statsCache.set(key, data);
  }
};

exports.invalidate = () => {
  version++;
  statsCache.flushAll();
};