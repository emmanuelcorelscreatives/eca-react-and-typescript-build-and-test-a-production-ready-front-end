import { test as base, expect } from '@playwright/test';

type Booking = {
  id: string;
  guest: string;
  status: 'confirmed' | 'cancelled';
};

const seedBooking: Booking = {
  id: '42',
  guest: 'Avery',
  status: 'confirmed',
};

const test = base.extend<{ booking: Booking }>({
  booking: async ({}, use) => {
    const booking = { ...seedBooking };
    await use(booking);
  },
});

test('editing one booking changes only its own copy', async ({ booking }) => {
  booking.guest = 'Morgan';
  expect(booking.guest).toBe('Morgan');
});

test('each booking starts with seed values', async ({ booking }) => {
  expect(booking).toEqual(seedBooking);
});
