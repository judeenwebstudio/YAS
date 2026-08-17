export class QikinkError extends Error {
  constructor(message: string, public statusCode: number = 400) {
    super(message);
    this.name = "QikinkError";
  }
}

export class QikinkInvalidCredentialsError extends QikinkError {
  constructor(message = "Invalid Qikink client credentials") {
    super(message, 401);
    this.name = "QikinkInvalidCredentialsError";
  }
}

export class QikinkUnavailableError extends QikinkError {
  constructor(message = "Qikink API service is currently unavailable") {
    super(message, 503);
    this.name = "QikinkUnavailableError";
  }
}

export class QikinkMalformedResponseError extends QikinkError {
  constructor(message = "Received malformed response from Qikink API") {
    super(message, 502);
    this.name = "QikinkMalformedResponseError";
  }
}

export class QikinkRateLimitError extends QikinkError {
  constructor(message = "Qikink API rate limit exceeded (max 30 requests per minute)") {
    super(message, 429);
    this.name = "QikinkRateLimitError";
  }
}
