import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Произошла ошибка при работе с облачной базой данных.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let parsedText = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error) {
          parsedText = parsed.error;
        }
      } catch {
        // Not JSON
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F7F2] dark:bg-[#121814] text-[#18211B] dark:text-[#F2F5EE]">
          <div className="max-w-md w-full rounded-2xl border border-[#DCE2D4] dark:border-[#27332A] bg-white dark:bg-[#19211B] p-6 space-y-4">
            <h1 className="font-display text-2xl font-semibold">
              Не удалось выполнить операцию
            </h1>
            <p className="text-sm opacity-80 leading-relaxed">{parsedText}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#2A6B49] text-white text-xs font-semibold hover:opacity-90"
            >
              Перезагрузить экран
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
