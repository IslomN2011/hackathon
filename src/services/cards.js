import { User } from '../db/models/User.js';
import { generateCardNumber } from '../utils/luhn.js';

export async function generateUniqueCardNumber(brand = 'humo') {
  for (let i = 0; i < 10; i++) {
    const candidate = generateCardNumber(brand);
    const exists = await User.exists({ cardNumber: candidate });
    if (!exists) return candidate;
  }
  return generateCardNumber(brand);
}
