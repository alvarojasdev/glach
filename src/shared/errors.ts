/** The caller is known but not allowed to do this. Transports map it (redirect, HTTP 403, ...). */
export class ForbiddenError extends Error {
  constructor(message = "No tienes permiso para hacer esto.") {
    super(message);
    this.name = "ForbiddenError";
  }
}
