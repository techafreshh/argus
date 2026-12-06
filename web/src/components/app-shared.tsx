import type { ReactNode } from "react";
import {
	BellIcon,
	FileTextIcon,
	GaugeIcon,
	GlobeIcon,
	HistoryIcon,
	ListPlusIcon,
	ReceiptTextIcon,
	WebhookIcon,
	WrenchIcon,
} from "lucide-react";

export type SidebarNavItem = {
	title: string;
	path?: string;
	icon?: ReactNode;
	subItems?: SidebarNavItem[];
};

export type SidebarNavGroup = {
	label: string;
	items: SidebarNavItem[];
};

export const navGroups: SidebarNavGroup[] = [
	{
		label: "Watch",
		items: [
			{ title: "Globe", path: "/app", icon: <GlobeIcon /> },
			{ title: "Watchlist", path: "/app/watchlist", icon: <ListPlusIcon /> },
			{ title: "Alerts", path: "/app/alerts", icon: <BellIcon /> },
		],
	},
	{
		label: "Intelligence",
		items: [
			{ title: "Reports", path: "/app/reports", icon: <FileTextIcon /> },
			{ title: "Analogs", path: "/app/analogs", icon: <HistoryIcon /> },
			{ title: "Receipts", path: "/app/receipts", icon: <ReceiptTextIcon /> },
			{ title: "Toolbox", path: "/app/toolbox", icon: <WrenchIcon /> },
		],
	},
	{
		label: "System",
		items: [
			{ title: "Channels", path: "/app/channels", icon: <WebhookIcon /> },
			{ title: "Spend & eval", path: "/app/spend-eval", icon: <GaugeIcon /> },
		],
	},
];

export const navLinks: SidebarNavItem[] = navGroups.flatMap((group) => group.items);

/** Active-route test that understands the `/app` index and nested paths. */
export function isNavActive(path: string | undefined, pathname: string | undefined): boolean {
	if (!path || !pathname) return false;
	if (path === pathname) return true;
	return path !== "/app" && pathname.startsWith(`${path}/`);
}

/** Call to action when a gated pipeline action 401s: GitHub sign-in and a
 * bounce back to the room. Renders even while auth is disabled — GitHub
 * answers 404 and the room keeps working, so the CTA is only exposed where
 * a 401 actually happened. */
export function GitHubSignInCta({ next = "/app" }: { next?: string }) {
	return (
		<a
			className="btn btn--primary"
			data-testid="github-signin"
			href={`/api/auth/login?next=${encodeURIComponent(next)}`}
		>
			Sign in with GitHub
		</a>
	);
}
