/**
 * A simple logging service to report errors.
 * In a real-world application, this would integrate with a remote logging service
 * like Sentry, LogRocket, or Datadog.
 */

// Interface for additional context to be sent with the error log.
export interface LogContext {
  action?: string; // e.g., 'handleApplyPaint', 'initDB'
  component?: string; // e.g., 'App', 'ResultDisplay'
  source?: string; // e.g., 'global-error-handler'
  [key: string]: any; // Allow any other relevant data
}

/**
 * Initializes the logging service.
 * This could involve setting up user identification, etc.
 */
export const init = (): void => {
  // In a real service, you might initialize an SDK here.
  console.log("Error logging service initialized.");
};

/**
 * Logs an error, simulating sending it to a remote service.
 * @param error The error object to log. Can be of any type, but we handle Error instances specifically.
 * @param context Additional context about the error.
 */
export const logError = (error: unknown, context: LogContext = {}): void => {
  const timestamp = new Date().toISOString();
  let errorMessage = 'An unknown error occurred';
  let stackTrace = 'No stack trace available';

  if (error instanceof Error) {
    errorMessage = error.message;
    stackTrace = error.stack || 'No stack trace available';
  } else if (typeof error === 'string') {
    errorMessage = error;
  } else if (typeof error === 'object' && error !== null) {
    errorMessage = JSON.stringify(error);
  }

  // Structure the log payload. This is what would be sent to the logging service.
  const logPayload = {
    timestamp,
    message: errorMessage,
    stack: stackTrace,
    context,
    // You could add more global context here, like user agent, URL, etc.
    url: typeof window !== 'undefined' ? window.location.href : 'server',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'server',
  };

  // In a real app, you would replace this console log with an API call to your logging service.
  // e.g., Sentry.captureException(error, { extra: context });
  console.error('[ErrorLogger] Caught Exception:', logPayload);
};
