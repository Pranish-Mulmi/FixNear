const jwt = require('jsonwebtoken');

/**
 * Verifies the Authorization: Bearer <token> header and attaches the decoded
 * payload to req.user. The token was signed at login/register with exactly
 * { id, role, providerId }, so nothing here trusts anything the client sends
 * in the request body about who they are.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Missing or invalid Authorization header' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, role, providerId }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Blocks a route unless the authenticated user's role is in `roles`.
 * This is the server-side enforcement of "a customer account can never act
 * as a provider and vice versa" — the frontend's role check is only a UX
 * convenience, this is what actually can't be bypassed by calling the API
 * directly.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: `This action requires role: ${roles.join(' or ')}` });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
