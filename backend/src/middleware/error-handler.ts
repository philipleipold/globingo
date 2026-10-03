import type { ErrorRequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../errors.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  if (err instanceof z.ZodError) {
    res.status(400).json({
      error: { code: "INVALID_REQUEST", message: z.prettifyError(err) },
    });
    return;
  }

  // Client errors from express.json(), e.g. malformed JSON or a too large body.
  if (err.expose && typeof err.status === "number") {
    res.status(err.status).json({
      error: { code: "INVALID_REQUEST", message: err.message },
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong." },
  });
};
