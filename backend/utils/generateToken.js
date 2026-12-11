const jwt = require('jsonwebtoken');
const { getConfig } = require('../config/env');

function generateToken(userId, role) {
  const { jwtSecret, jwtExpiresIn } = getConfig();
  return jwt.sign({ id: userId, role }, jwtSecret, { expiresIn: jwtExpiresIn });
}

module.exports = generateToken;
