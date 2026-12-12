export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function parseInput(schema, values) {
  const result = schema.safeParse(values);
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) {
    const name = issue.path.join(".") || "form";
    if (!fields[name]) fields[name] = issue.message;
  }
  throw new ApiError(400, "INVALID_INPUT", "Check the submitted fields.", fields);
}

export function errorHandler(logger = console) {
  return (error, request, response, next) => {
    if (response.headersSent) return next(error);
    if (error.type === "entity.parse.failed") error = new ApiError(400, "INVALID_JSON", "The request body must contain valid JSON.");
    if (error.type === "entity.too.large") error = new ApiError(413, "BODY_TOO_LARGE", "The request body is too large.");
    if (error instanceof ApiError) {
      return response.status(error.status).json({ error: { code: error.code, message: error.message, ...(error.fields ? { fields: error.fields } : {}) } });
    }
    // Avoid logging request bodies, credentials, tokens, or database connection strings.
    logger.error("Unhandled API error", { name: error.name || "Error", code: error.code || "UNKNOWN" });
    return response.status(500).json({ error: { code: "INTERNAL_ERROR", message: "The server failed to complete the request. Try again." } });
  };
}
