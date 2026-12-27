/**
 * An error thrown by one part of the client is reported and the rest carries on. Without a boundary
 * a render error unmounts React's whole tree, the socket provider included, whose cleanup closes the
 * connection. The view that threw is left out, logged, and drawn again on the next click.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import { Children, Component, ErrorInfo, isValidElement, ReactNode } from 'react';

import { reportReactError } from '#base/context/client-errors';

interface ViewErrorBoundaryProps {
    children?: ReactNode;
}

interface ViewErrorBoundaryState {
    failed: boolean;
}

export class ViewErrorBoundary extends Component<ViewErrorBoundaryProps, ViewErrorBoundaryState> {
    public override state: ViewErrorBoundaryState = { failed: false };

    public static getDerivedStateFromError(): ViewErrorBoundaryState {
        return { failed: true };
    }

    public override componentDidCatch(error: Error, info: ErrorInfo): void {
        // Before the log: the client errors plugin's report keeps the component stack.
        reportReactError(error, info.componentStack);
        NitroLogger.error('Uncaught client error', error, info.componentStack);

        window.addEventListener('pointerdown', this.retry, { capture: true, once: true });
    }

    public override componentWillUnmount(): void {
        window.removeEventListener('pointerdown', this.retry, { capture: true });
    }

    private retry = (): void => this.setState({ failed: false });

    public override render(): ReactNode {
        return this.state.failed ? null : this.props.children;
    }
}

/** Puts each of its children in a boundary of its own, so one that throws leaves its siblings drawn. */
export const ViewErrorBoundaries = ({ children }: ViewErrorBoundaryProps) =>
    Children.map(children, child => (isValidElement(child) ? <ViewErrorBoundary>{child}</ViewErrorBoundary> : child));
