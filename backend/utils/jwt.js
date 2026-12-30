const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

const JWT_ISSUER = 'placement-drive-api';

const signToken = (user) => {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiresIn,
      issuer: JWT_ISSUER,
    }
  );
};

const verifyToken = (token) => {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
  });
};

module.exports = {
  signToken,
  verifyToken,
};
