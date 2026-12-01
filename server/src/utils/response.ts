export const success = (data: unknown, message = 'Success') => ({
  success: true,
  message,
  data,
});

export const paginated = (
  data: unknown,
  total: number,
  page: number,
  limit: number
) => ({
  success: true,
  data,
  pagination: {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  },
});

export const error = (message: string, statusCode = 500, details?: unknown) => ({
  success: false,
  message,
  ...(details ? { details } : {}),
});
