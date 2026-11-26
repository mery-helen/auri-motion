export function isValidCpf(value: string): boolean {
  if (typeof value !== 'string') return false;
  if (!/^\d{11}$/.test(value)) return false;
  if (/^(\d)\1{10}$/.test(value)) return false;

  const digits = value.split('').map((digit) => Number(digit));

  const firstDigit = calculateVerifierDigit(digits.slice(0, 9), 10);
  if (firstDigit !== digits[9]) return false;

  const secondDigit = calculateVerifierDigit(digits.slice(0, 10), 11);
  return secondDigit === digits[10];
}

function calculateVerifierDigit(digits: number[], initialWeight: number): number {
  const total = digits.reduce(
    (sum, digit, index) => sum + digit * (initialWeight - index),
    0,
  );
  const remainder = total % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export const CPF_INVALID_MESSAGE = 'CPF inválido.';
