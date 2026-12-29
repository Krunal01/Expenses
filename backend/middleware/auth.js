const User = require('../models/User');

const COOKIE_NAME = 'et_session';

const authMiddleware = async (req, res, next) => {
  try {
    const sessionId = req.cookies?.[COOKIE_NAME];
    if (!sessionId) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const user = await User.findById(sessionId).select('-password');
    if (!user) {
      res.clearCookie(COOKIE_NAME);
      return res.status(401).json({ message: 'Session invalid' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Authentication failed' });
  }
};

module.exports = { authMiddleware, COOKIE_NAME };
