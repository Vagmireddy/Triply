import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const tripSchema = z.object({
  name: z.string().min(2),
  destinationId: z.string().min(1),
  startLocation: z.string().min(2),
  startDate: z.string(),
  endDate: z.string(),
  travellerCount: z.number().int().min(1),
  travelType: z.enum(['SOLO', 'COUPLE', 'FAMILY', 'FRIENDS', 'GROUP']),
  travelStyle: z.array(z.string()),
  transportation: z.array(z.string()),
  accommodation: z.enum(['BUDGET', 'MID_RANGE', 'LUXURY']),
  totalBudget: z.number().positive(),
  currency: z.string().default('USD'),
  notes: z.string().optional(),
});

export const expenseSchema = z.object({
  category: z.enum(['Transportation', 'Accommodation', 'Food', 'Activities', 'Shopping', 'Miscellaneous']),
  description: z.string().min(1),
  amount: z.number().positive(),
  currency: z.string().default('USD'),
  expenseDate: z.string(),
});

export const activitySchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  estimatedCost: z.number().optional(),
  orderIndex: z.number().int().default(0),
  notes: z.string().optional(),
  activityType: z.string().default('ACTIVITY'),
  attractionId: z.string().optional(),
});
