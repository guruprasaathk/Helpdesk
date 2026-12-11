const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getConfig } = require('../config/env');

async function protect(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized: missing authentication token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const { jwtSecret } = getConfig();
    const decoded = jwt.verify(token, jwtSecret);
    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Not authorized: user account not found or inactive' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized: invalid or expired token' });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: requires role (${roles.join(', ')})`,
      });
    }
    next();
  };
}

module.exports = { protect, authorize };
