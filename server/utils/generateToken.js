const jwt = require('jsonwebtoken');

function generateToken(userId, extra = {}) {
  return jwt.sign({ id: userId, iatMs: Date.now(), ...extra }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = { generateToken };
