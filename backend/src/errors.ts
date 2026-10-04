// Expected failures thrown by services; the error handler turns them into responses.
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function gameNotFound(): AppError {
  return new AppError(404, "GAME_NOT_FOUND", "Game not found.");
}
