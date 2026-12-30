import { HttpError } from '../utils/httpError.js'

// Express identifies error handlers by their four arguments.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return res.destroy()
  if (error instanceof HttpError) {
    return res.status(error.status).json(error.reason ? { reason: error.reason } : {})
  }
  // Raw parser, database and provider errors may contain private data.
  const status = [400, 413, 415].includes(error.status) ? error.status : 500
  res.status(status).json({})
}
