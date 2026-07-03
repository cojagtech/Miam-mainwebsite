const morgan = require('morgan');
const logger = require('../utils/logger');

module.exports = morgan('combined', {
  stream: {
    write: (message) => logger.http ? logger.http(message.trim()) : logger.info(message.trim()),
  },
});
