// Expand API Decimal notation with string operations; never round through Number.
export function expandDecimal(value: string): string | null {
  if (value.length > 256) return null;
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(value);
  if (!match) return null;
  const [, sign, integer, fraction = "", power = "0"] = match;
  const exponent = Number(power);
  // Numeric(38,12) and derived API percentages fit well within this display cap.
  if (!Number.isInteger(exponent) || Math.abs(exponent) > 100) return null;
  const digits = integer + fraction;
  const position = integer.length + exponent;
  if (position <= 0) return `${sign}0.${"0".repeat(-position)}${digits}`;
  if (position >= digits.length)
    return sign + digits + "0".repeat(position - digits.length);
  return sign + digits.slice(0, position) + "." + digits.slice(position);
}
