import { Component, type ReactNode } from "react";
import { ErrorPage } from "./ErrorPage";
import { Icon500 } from "./ErrorIcons";

export class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (!this.state.hasError) return this.props.children;
    return <ErrorPage code="500" title="خطا در نمایش صفحه"
      description="مشکلی در نمایش صفحه رخ داده است. لطفاً دوباره تلاش کنید."
      icon={<Icon500 />}
      primaryAction={{ label: "تلاش مجدد", onClick: () => window.location.reload() }} />;
  }
}
