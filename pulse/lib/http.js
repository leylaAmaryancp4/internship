export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function handleError(error) {
  if (error instanceof HttpError) {
    return Response.json(
      { error: error.message, details: error.details || undefined },
      { status: error.status }
    );
  }

  if (error?.name === "ZodError") {
    return Response.json(
      {
        error: "Check the form and try again.",
        details: error.issues.map((issue) => issue.message)
      },
      { status: 400 }
    );
  }

  console.error(error);
  return Response.json({ error: "Something went wrong." }, { status: 500 });
}
