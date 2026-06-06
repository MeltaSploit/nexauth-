const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const token = req.cookies?.authToken || req.headers['authorization']?.split(' ')[1];

  if (!token) {
    if (req.accepts('html')) {
      return res.redirect('/login?error=session_expired');
    }
    return res.status(401).json({ success: false, message: 'Akses ditolak. Token tidak ditemukan.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (req.accepts('html')) {
      res.clearCookie('authToken');
      return res.redirect('/login?error=session_expired');
    }
    return res.status(403).json({ success: false, message: 'Token tidak valid atau sudah kadaluarsa.' });
  }
};

module.exports = { authenticateToken };
