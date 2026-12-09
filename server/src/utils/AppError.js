/**
 * An error whose message is safe to show to the user, with the HTTP status to send.
 * `fields` maps form field names to messages, so the client can show each one next to its input.
 */
export class AppError extends Error {
  constructor(statusCode, message, fields) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.fields = fields;
  }
}
