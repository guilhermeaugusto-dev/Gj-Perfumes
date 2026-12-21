type StatusErro =
  | 400
  | 401
  | 403
  | 404
  | 409
  | 413
  | 415
  | 422
  | 429;

export class AppError extends Error {
  public readonly statusCode: StatusErro;

  constructor(
    message: string,
    statusCode: StatusErro = 400,
  ) {
    super(message);

    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}