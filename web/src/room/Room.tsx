// The ops room as one lazy chunk: everything behind /app. Code-split so the
// landing (and crawlers) never download the map libraries or the chat stack.
import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/app-shell";
import { RoomErrorBoundary } from "@/components/error-boundary";
import { EnsoProvider } from "@/shell/enso-context";
import OnboardingWizard from "../onboarding/OnboardingWizard";
import { ChatDrawerProvider } from "@/chat/chat-drawer";
import GlobePage from "../pages/GlobePage";
import WatchlistPage from "../pages/WatchlistPage";
import AlertsPage from "../pages/AlertsPage";
import ReceiptsPage from "../pages/ReceiptsPage";
import ReportsPage from "../pages/ReportsPage";
import SpendEvalPage from "../pages/SpendEvalPage";
import AnalogsPage from "../pages/AnalogsPage";
import ToolboxPage from "../pages/ToolboxPage";
import ChannelsPage from "../pages/ChannelsPage";
import NotFoundPage from "../pages/NotFoundPage";

export default function Room({ pathname }: { pathname: string }) {
	return (
		<RoomErrorBoundary resetKey={pathname}>
			<ChatDrawerProvider>
				<EnsoProvider>
					<AppShell pathname={pathname}>
						<Routes>
							<Route index element={<GlobePage />} />
							<Route path="watchlist" element={<WatchlistPage />} />
							<Route path="alerts" element={<AlertsPage />} />
							<Route path="receipts" element={<ReceiptsPage />} />
							<Route path="reports" element={<ReportsPage />} />
							<Route path="spend-eval" element={<SpendEvalPage />} />
							<Route path="analogs" element={<AnalogsPage />} />
							<Route path="toolbox" element={<ToolboxPage />} />
							<Route path="channels" element={<ChannelsPage />} />
							<Route path="*" element={<NotFoundPage />} />
						</Routes>
						<OnboardingWizard />
					</AppShell>
				</EnsoProvider>
			</ChatDrawerProvider>
		</RoomErrorBoundary>
	);
}
