import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canUseBackendCheckout,
  groupCheckoutItemsByShop,
  validateDeliveryAddress,
  validateUpiId,
} from '../checkout.ts';

test('validateUpiId accepts valid handles and rejects invalid formats', () => {
  assert.equal(validateUpiId('aarav@okaxis'), null);
  assert.equal(validateUpiId('priya.shop-1@ybl'), null);
  assert.ok(validateUpiId(''));
  assert.ok(validateUpiId('not-a-upi'));
  assert.ok(validateUpiId('@okaxis'));
});

test('validateDeliveryAddress flags missing fields and bad PIN codes', () => {
  assert.equal(
    validateDeliveryAddress({
      fullName: 'Aarav Mehta',
      street: '123 Main Street',
      city: 'Mumbai',
      zipCode: '400001',
      phone: '+91 9876543210',
    }),
    null,
  );
  assert.ok(
    validateDeliveryAddress({
      fullName: '',
      street: '123 Main Street',
      city: 'Mumbai',
      zipCode: '400001',
      phone: '+91 9876543210',
    }),
  );
  assert.ok(
    validateDeliveryAddress({
      fullName: 'Aarav Mehta',
      street: '123 Main Street',
      city: 'Mumbai',
      zipCode: '12',
      phone: '+91 9876543210',
    }),
  );
});

test('canUseBackendCheckout requires UUID shopId and productId on all items', () => {
  assert.equal(
    canUseBackendCheckout([
      {
        productId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        shopId: '11111111-1111-4111-8111-111111111111',
      },
    ]),
    true,
  );
  assert.equal(canUseBackendCheckout([{ productId: 'demo-1', shopId: undefined }]), false);
  assert.equal(canUseBackendCheckout([]), false);
});

test('groupCheckoutItemsByShop returns groups sorted deterministically by key', () => {
  const groups = groupCheckoutItemsByShop([
    { productId: 'p1', shopId: 'shop-b', sellerId: 's2', price: 100, quantity: 1 },
    { productId: 'p2', shopId: 'shop-a', sellerId: 's1', price: 200, quantity: 1 },
    { productId: 'p3', shopId: 'shop-b', sellerId: 's2', price: 50, quantity: 2 },
  ]);
  assert.deepEqual(
    groups.map(([key, items]) => [key, items.length]),
    [
      ['shop-a', 1],
      ['shop-b', 2],
    ],
  );
});
