
/**
 * @fileoverview Funciones utilitarias para la validación y manipulación de fechas en formato año-mes.
 */

export function isValidYearMonth(value: string): boolean {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  return Boolean(match && Number(match[1]) >= 1000);
}
