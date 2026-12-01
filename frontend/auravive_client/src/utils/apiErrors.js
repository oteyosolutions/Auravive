// Helpers that turn failed API requests into messages people can understand.

// Django REST Framework returns errors per field, for example:
// { "email": ["A user with this email already exists."] }
export const getFieldErrors = (error) => {
  const data = error?.response?.data;

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {};
  }

  const fields = {};

  Object.entries(data).forEach(([field, value]) => {
    const messages = Array.isArray(value) ? value : [value];
    fields[field] = messages.map((item) => String(item)).join(' ');
  });

  return fields;
};

export const getErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  // No response at all: offline, server asleep, or request timed out.
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') {
      return 'The server is taking too long to respond. Please try again in a moment.';
    }

    return 'Could not reach the server. Please check your internet connection and try again.';
  }

  const { status, data } = error.response;

  if (status === 429) {
    return 'Too many attempts. Please wait a minute and try again.';
  }

  if (status >= 500) {
    return 'The server had a problem. Please try again shortly.';
  }

  if (data && typeof data === 'object') {
    if (data.detail) {
      return String(data.detail);
    }

    if (data.error) {
      return String(data.error);
    }

    const firstFieldMessage = Object.values(getFieldErrors(error))[0];

    if (firstFieldMessage) {
      return firstFieldMessage;
    }
  }

  return fallback;
};