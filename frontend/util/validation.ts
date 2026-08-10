export const REQUIRED_FIELD_ERROR = "Обезательное поле!";

export const requiredFields = <T extends Record<string, unknown>>(
  values: T,
  fields: Array<keyof T>,
): Partial<Record<keyof T, string>> =>
  fields.reduce<Partial<Record<keyof T, string>>>((errors, field) => {
    if (!String(values[field] ?? "").trim())
      errors[field] = REQUIRED_FIELD_ERROR;
    return errors;
  }, {});
