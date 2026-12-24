import { AssetErrorContext } from "../../asset-errors";
import { Component, type ReactNode } from "react";
/** Keep geometry and editing available if a texture cannot load or decode. */
export class PanelTextureBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  static contextType = AssetErrorContext;
  declare context: React.ContextType<typeof AssetErrorContext>;
  componentDidCatch() {
    this.context?.error("asset-failed", "A panel texture could not be loaded.");
  }
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
