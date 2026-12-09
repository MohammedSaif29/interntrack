import { AppError } from '../utils/AppError.js';

/** Turns Zod issues into `{ fieldName: firstMessage }` for the client to show beside each input. */
export function issuesToFields(issues) {
  const fields = {};
  for (const issue of issues) {
    const key = issue.path.length ? issue.path.join('.') : '_form';
    fields[key] ??= issue.message;
  }
  return fields;
}

/**
 * Validates `req.params`, `req.query` and `req.body` against Zod schemas before the controller runs.
 * The parsed values (trimmed, type-converted, unknown keys removed) are put on `req.valid`,
 * because Express 5 makes `req.query` read-only. Controllers only read from `req.valid`.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    req.valid = {};
    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        const { issues } = result.error;
        const message =
          issues.length === 1 ? issues[0].message : 'Please fix the highlighted fields.';
        throw new AppError(400, message, issuesToFields(issues));
      }
      req.valid[part] = result.data;
    }
    next();
  };
}
