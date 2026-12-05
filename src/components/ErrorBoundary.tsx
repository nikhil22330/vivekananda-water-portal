import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'अपेक्षित नसलेली तांत्रिक अडचण आली.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application boundary caught error:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8EF] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#07552B]/20 rounded-2xl p-6 shadow-sm text-center">
            <h2 className="text-xl font-bold text-[#063D22] mb-2">
              तांत्रिक अडचण आली आहे
            </h2>
            <p className="text-sm text-[#202820]/80 mb-5">
              कृपया पृष्ठ पुन्हा लोड करा. समस्या कायम राहिल्यास संस्थेच्या कार्यालयाशी संपर्क साधा.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#07552B] text-white text-sm font-semibold hover:bg-[#063D22] transition-colors"
            >
              पृष्ठ पुन्हा लोड करा
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
