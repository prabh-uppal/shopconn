const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;
const PIN_REGEX = /^[A-Za-z0-9\s-]{4,12}$/;

export interface CheckoutAddressInput {
  fullName: string;
  street: string;
  city: string;
  zipCode: string;
  phone: string;
}

export function isUuid(value: string | undefined | null): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function validateUpiId(upiId: string): string | null {
  const trimmed = upiId.trim();
  if (!trimmed) return 'Please enter your UPI ID.';
  if (!UPI_ID_REGEX.test(trimmed)) return 'Enter a valid UPI ID (e.g. name@okaxis).';
  return null;
}

export function validateDeliveryAddress(address: CheckoutAddressInput): string | null {
  if (address.fullName.trim().length < 2) return 'Please enter your full name.';
  if (address.street.trim().length < 3) return 'Please enter your street address.';
  if (address.city.trim().length < 2) return 'Please enter your city and state.';
  if (!PIN_REGEX.test(address.zipCode.trim())) return 'Please enter a valid PIN or postal code.';
  if (address.phone.trim().length < 7) return 'Please enter a valid phone number.';
  return null;
}

export function canUseBackendCheckout(
  items: Array<{ productId?: string; shopId?: string }>,
): boolean {
  return items.length > 0 && items.every((item) => isUuid(item.productId) && isUuid(item.shopId));
}

export function groupCheckoutItemsByShop<T extends { shopId?: string; sellerId: string }>(
  items: T[],
): Array<[string, T[]]> {
  const grouped = new Map<string, T[]>();
  for (const item of items) {
    const key = item.shopId || item.sellerId;
    const list = grouped.get(key) ?? [];
    list.push(item);
    grouped.set(key, list);
  }
  return Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b));
}
