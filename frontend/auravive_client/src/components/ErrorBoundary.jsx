import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Hook for an error-tracking service (for example Sentry) later.
    console.error('Unexpected error:', error, info);
  }

  componentDidUpdate(prevProps) {
    // Recover automatically when the person navigates to another page.
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <h1 className="text-2xl font-semibold text-slate-800">
            Something went wrong
          </h1>
          <p className="mt-3 text-slate-600">
            We are sorry. This page could not be displayed. Please try again.
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-emerald-600 px-4 py-3 font-medium text-white hover:bg-emerald-700"
            >
              Reload the page
            </button>
            <a
              href="/"
              className="rounded-xl border border-slate-300 px-4 py-3 font-medium text-slate-700 hover:bg-slate-50"
            >
              Go to the home page
            </a>
          </div>

          <p className="mt-6 text-sm text-slate-500">
            If you are in crisis or need urgent help, call{' '}
            <a href="tel:999" className="font-medium underline">999</a> or{' '}
            <a href="tel:112" className="font-medium underline">112</a>, or Kenya
            Red Cross on{' '}
            <a href="tel:1199" className="font-medium underline">1199</a>{' '}
            (toll-free).
          </p>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;