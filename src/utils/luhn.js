import crypto from 'node:crypto';

export function luhnCheckDigit(digits15) {
  let sum = 0;
  for (let i = 0; i < digits15.length; i++) {
    let d = Number(digits15[digits15.length - 1 - i]);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return String((10 - (sum % 10)) % 10);
}

export function isValidLuhn(cardNumber) {
  const clean = String(cardNumber || '').replace(/\D/g, '');
  if (clean.length !== 16) return false;
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    let d = Number(clean[15 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export function generateCardNumber(brand = 'humo') {
  const prefix = brand === 'uzcard' ? '8600' : '9860';
  let body = prefix;
  for (let i = 0; i < 11; i++) {
    body += String(crypto.randomInt(0, 10));
  }
  return body + luhnCheckDigit(body);
}
