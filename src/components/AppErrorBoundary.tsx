import React from 'react';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'حدث خطأ غير متوقع في التطبيق',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0d0b] p-6 text-[#f5f0e8]"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#d4a359]/40 bg-[#171411] p-6 text-center shadow-2xl flex flex-col gap-4">
            <h1 className="font-display text-xl font-bold text-[#f5f0e8]">
              حدث خطأ غير متوقع أثناء التشغيل
            </h1>
            <p className="text-sm text-[#c5bba9] leading-relaxed">
              تم الحفاظ على بيانات تقدمك ومخزونك دون حذف. أعد تحميل الصفحة للمتابعة بأمان.
            </p>
            {this.state.errorMessage && (
              <div className="rounded-lg bg-[#110f0c] border border-[#f5f0e8]/10 px-3 py-2 text-xs text-[#e8be74] break-words">
                {this.state.errorMessage}
              </div>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-center px-5 py-2.5 rounded-lg bg-[#d4a359] hover:bg-[#dfb26c] text-[#14110d] text-sm font-bold cursor-pointer transition-colors"
            >
              إعادة تحميل اللعبة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
