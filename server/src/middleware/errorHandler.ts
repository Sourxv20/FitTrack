import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  if (
    err instanceof Prisma.PrismaClientInitializationError ||
    ["P1001", "P1002", "P2021", "P2022", "P2024"].includes(err.code)
  ) {
    res
      .status(503)
      .json({ success: false, message: "Cloud service temporarily unavailable. Please try again later." });
    return;
  }
  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    }));

    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: formattedErrors,
    });
    return;
  }

  // Handle Prisma unique constraint violations (e.g. duplicate email)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = (err.meta?.target as string[])?.join(", ") || "field";
      res.status(409).json({
        success: false,
        message: `An account or record with this ${target} already exists.`,
      });
      return;
    }

    if (err.code === "P2025") {
      res.status(404).json({
        success: false,
        message: "Record not found.",
      });
      return;
    }
  }

  console.error("Server error", err.name, err.code);

  res.status(err.status || 500).json({
    success: false,
    message: "Request failed. Please try again.",
  });
}
