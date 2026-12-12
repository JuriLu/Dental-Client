/**
 * Texts for validation errors. Schemas take them as a parameter instead of calling i18n themselves,
 * so they stay plain functions: usable in tests, and later on the server.
 */
export type ValidationMessages = {
  required: string;
  email: string;
  phone: string;
  /** Not a number, or too many decimals. */
  number: string;
  wholeNumber: string;
  min: (min: number) => string;
  max: (max: number) => string;
  /** Not HH:MM. */
  time: string;
  /** Not a real date in the chosen format; `format` is shown to the user, e.g. `DD/MM/YYYY`. */
  date: (format: string) => string;
  endAfterStart: string;
  /** An appointment's end time is not after its start time. */
  appointmentEnd: string;
  invoicePrefix: string;
};
