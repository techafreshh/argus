import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import LandingPage from "./landing/LandingPage";

import { GateSplash, SignInScreen, useAppGate } from "@/auth/AuthGate";

// The ops room never loads with the landing: split at the route boundary.
const Room = lazy(() => import("./room/Room"));

/** Pre-landing deep links keep working by moving into the room. */
const LEGACY_PATHS = [
	"watchlist",
	"alerts",
	"receipts",
	"reports",
	"spend-eval",
	"analogs",
	"toolbox",
	"channels",
] as const;

/** The control room: the showpiece landing lives at the crawlable root, the
 * ops room under /app. When the GitHub gate is armed, the room only mounts
 * for a signed-in operator; the landing and the 404 stay open by design
 * (link previews and the pitch never need a session). */
export default function App() {
	const { pathname } = useLocation();
	const gate = useAppGate();

	// Leaving the landing hands scroll back to the browser from the top.
	useEffect(() => {
		if (pathname !== "/") window.scrollTo(0, 0);
	}, [pathname]);

	if (pathname === "/") return <LandingPage />;

	return (
		<Routes>
			{LEGACY_PATHS.map((p) => (
				<Route
					key={p}
					path={p}
					element={<Navigate to={`/app/${p}`} replace />}
				/>
			))}
			<Route
				path="/app/*"
				element={
					gate === "pending" ? (
						<GateSplash />
					) : gate === "signin" ? (
						<SignInScreen />
					) : (
						<Suspense fallback={<GateSplash />}>
							<Room pathname={pathname} />
						</Suspense>
					)
				}
			/>
			<Route path="*" element={<LandingPage notFound />} />
		</Routes>
	);
}
