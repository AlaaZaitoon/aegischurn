import { Component, type ErrorInfo, type ReactNode } from 'react';
import { CssCardFallback } from '../../canvas/CssCardFallback';
import { useChurnStore } from '../../stores/useChurnStore';

interface WebGLErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    const store = useChurnStore.getState();
    store.setWebglFailed(true);
    store.setSceneCompiled(true);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <CssCardFallback />;
    }
    return this.props.children;
  }
}
