const baseUrl = (process.env.OTP_SERVICE_URL || 'http://otp-service:5100').replace(/\/$/, '');

module.exports = async function callOtpService(path, body) {
  const apiKey = process.env.OTP_SERVICE_API_KEY;
  if (!apiKey) {
    const error = new Error('OTP service is not configured');
    error.status = 503;
    throw error;
  }

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-otp-service-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    const error = new Error('Email verification service is unavailable');
    error.status = 503;
    throw error;
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || 'Email verification request failed');
    error.status = response.status;
    error.attemptsRemaining = result.attemptsRemaining;
    error.retryAfterSeconds = result.retryAfterSeconds;
    throw error;
  }
  return result;
};