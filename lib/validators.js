import { z } from 'zod';

export const createOrderSchema = z.object({
  menuId:       z.string().uuid(),
  date:         z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  slot:         z.string().min(1),
  guestsCount:  z.number().int().min(1).max(50),
  guestNames:   z.array(z.string().min(1)).min(1).max(50),
  customer: z.object({
    name:  z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(7)
  }),
  specialRequests: z.string().max(1000).optional().nullable()
}).refine(v => v.guestNames.length === v.guestsCount, {
  message: 'guestNames length must equal guestsCount',
  path: ['guestNames']
});

export const verifyPaymentSchema = z.object({
  bookingId:          z.string().uuid(),
  razorpay_order_id:  z.string().min(1),
  razorpay_payment_id:z.string().min(1),
  razorpay_signature: z.string().min(1)
});
