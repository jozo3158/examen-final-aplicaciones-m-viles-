const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'inspectaapp-secreto-cambiar-en-produccion';

function firmar(usuario) {
  return jwt.sign({ sub: usuario.id, email: usuario.email }, SECRET, { expiresIn: '7d' });
}

// 401: sin token / token invalido o vencido
function requiereToken(req, res, next) {
  const h = req.headers.authorization || '';
  const [tipo, token] = h.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Token requerido' });
  }
  try {
    const p = jwt.verify(token, SECRET);
    req.usuarioId = p.sub;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Token invalido o vencido' });
  }
}
module.exports = { firmar, requiereToken };
