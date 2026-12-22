const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided, authorization denied.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Token is invalid or expired.' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  verifyToken(req, res, () => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions for this resource.' });
    }
    return next();
  });
};

const verifyAdmin = requireRole('admin');
const verifyExamUser = requireRole('exam_user', 'student');

module.exports = { verifyToken, requireRole, verifyAdmin, verifyExamUser };