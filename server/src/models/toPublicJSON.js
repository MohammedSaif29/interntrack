/**
 * Shapes a document for API responses: exposes `id` instead of `_id`
 * and never sends internal fields such as `__v` or `passwordHash`.
 * Used as the `toJSON.transform` option of every schema.
 */
export function toPublicJSON(_doc, ret) {
  if (ret._id) {
    ret.id = ret._id.toString();
    delete ret._id;
  }
  delete ret.__v;
  delete ret.passwordHash;
  return ret;
}
