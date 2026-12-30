const devOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173']

export function localAccess(req, res, next) {
  const { host, origin } = req.headers
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(host)
  if (!local || (origin !== undefined && origin !== 'http://' + host && !devOrigins.includes(origin))) {
    return res.sendStatus(403)
  }
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  })
  next()
}
