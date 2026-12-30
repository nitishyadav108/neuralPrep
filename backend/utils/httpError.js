export class HttpError extends Error {
  constructor(status, reason) {
    super(reason ?? 'Request failed')
    this.status = status
    this.reason = reason
  }
}
