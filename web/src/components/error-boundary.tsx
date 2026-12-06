import { Component, type ErrorInfo, type ReactNode } from "react";

/** Keeps one broken panel from blanking the whole room. Resets when the
 * route changes so a bad report cannot poison the next page. */
export class RoomErrorBoundary extends Component<
	{ children: ReactNode; resetKey?: string },
	{ error: Error | null }
> {
	state: { error: Error | null } = { error: null };

	static getDerivedStateFromError(error: Error) {
		return { error };
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		// The console is the only sink that survives a render crash; the
		// boundary itself keeps the sidebar and navigation alive.
		console.error("ARGUS room crashed:", error, info.componentStack);
	}

	componentDidUpdate(prevProps: { resetKey?: string }) {
		if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
			this.setState({ error: null });
		}
	}

	render() {
		if (this.state.error) {
			return (
				<div className="page">
					<div className="empty-state empty-state--detail">
						<p className="empty-state__title">This panel hit an error</p>
						<p className="empty-state__body">
							The rest of the room still works. Reload to retry this surface.
						</p>
						<pre className="dump">{this.state.error.message}</pre>
						<button
							type="button"
							className="btn btn--primary"
							onClick={() => window.location.reload()}
						>
							Reload
						</button>
					</div>
				</div>
			);
		}
		return this.props.children;
	}
}
