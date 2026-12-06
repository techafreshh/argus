import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
	BellIcon,
	FileTextIcon,
	GaugeIcon,
	GlobeIcon,
	HistoryIcon,
	ListPlusIcon,
	MessageCircleIcon,
	OrbitIcon,
	ReceiptTextIcon,
	WebhookIcon,
	WrenchIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import {
	CommandPalette as BeUICommandPalette,
	type CommandItem,
} from "@/components/motion/command-palette";
import { useChatDrawer } from "@/chat/chat-drawer";
import { listAlerts, listWatches, type AlertItem, type Watch } from "@/api";

/** Rooms and surfaces the palette can jump to. */
const PLACES: Array<{ label: string; path: string; icon: CommandItem["icon"] }> = [
	{ label: "Globe — live SST watch", path: "/app", icon: GlobeIcon },
	{ label: "Watchlist — add a watch", path: "/app/watchlist", icon: ListPlusIcon },
	{ label: "Alerts — approval queue", path: "/app/alerts", icon: BellIcon },
	{ label: "Reports — graded intelligence", path: "/app/reports", icon: FileTextIcon },
	{ label: "Analogs — closest years", path: "/app/analogs", icon: HistoryIcon },
	{ label: "Receipts — every tool call", path: "/app/receipts", icon: ReceiptTextIcon },
	{ label: "Toolbox — source registry", path: "/app/toolbox", icon: WrenchIcon },
	{ label: "Channels — webhook delivery", path: "/app/channels", icon: WebhookIcon },
	{ label: "Spend & eval — budget, probes", path: "/app/spend-eval", icon: GaugeIcon },
];

/** Catalog-backed examples: every one routes to a real pipeline. */
const EXAMPLES = [
	"Is flooding worsening here?",
	"Any active fire anomalies this week?",
	"Is a drought developing here?",
] as const;

/** ⌘K: jump anywhere, or ask ARGUS a question (streams into the chat dock).
 * Fuzzy filter, grouped results, keyboard cursor — beUI command palette. */
export function CommandPalette() {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [watches, setWatches] = useState<Watch[]>([]);
	const [alerts, setAlerts] = useState<AlertItem[]>([]);
	const navigate = useNavigate();
	const { openChat } = useChatDrawer();

	// Index the live room on open: watches, filed reports and recent alerts
	// become jump targets, so ⌘K searches the product, not just static routes.
	useEffect(() => {
		if (!open) return;
		let alive = true;
		Promise.all([listWatches(), listAlerts()])
			.then(([nextWatches, nextAlerts]) => {
				if (!alive) return;
				setWatches(nextWatches);
				setAlerts(nextAlerts);
			})
			.catch(() => {
				/* offline or gated: the static places still work */
			});
		return () => {
			alive = false;
		};
	}, [open]);

	const question = query.trim();
	const items: CommandItem[] = [
		...(question
			? [
					{
						id: "ask-argus",
						label: `Ask ARGUS — “${question}”`,
						group: "Ask the Earth",
						keywords: ["question", "ask", "chat", "pipeline"],
						icon: OrbitIcon,
						hint: "Enter",
						onSelect: () => openChat(question),
					},
				]
			: []),
		{
			id: "open-chat",
			label: "Open the chat dock",
			group: "Ask the Earth",
			keywords: ["chat", "conversation", "ag-ui"],
			icon: MessageCircleIcon,
			onSelect: () => openChat(),
		},
		...EXAMPLES.map((example, i) => ({
			id: `example-${i}`,
			label: example,
			group: "Try one",
			keywords: ["example", "recipe"],
			icon: OrbitIcon,
			onSelect: () => openChat(example),
		})),
		...watches.slice(0, 8).map((watch) => ({
			id: `watch-${watch.id}`,
			label: `Watch — ${watch.name}`,
			group: "Watches",
			keywords: ["watch", watch.template, watch.cadence, watch.question],
			icon: ListPlusIcon,
			hint: "Receipts",
			onSelect: () =>
				navigate(`/app/receipts?watch=${encodeURIComponent(watch.id)}`),
		})),
		...alerts
			.filter((alert) => alert.report_id)
			.slice(0, 6)
			.map((alert) => ({
				id: `report-${alert.report_id}`,
				label: `Report — ${alert.title}`,
				group: "Reports",
				keywords: ["report", "graded", "filed", alert.status],
				icon: FileTextIcon,
				onSelect: () =>
					navigate(`/app/reports?report=${encodeURIComponent(alert.report_id ?? "")}`),
			})),
		...alerts.slice(0, 6).map((alert) => ({
			id: `alert-${alert.id}`,
			label: `Alert — ${alert.title}`,
			group: "Alerts",
			keywords: ["alert", "queue", alert.status],
			icon: BellIcon,
			onSelect: () =>
				navigate(`/app/alerts?alert=${encodeURIComponent(alert.id)}`),
		})),
		...PLACES.map((place) => ({
			id: `go-${place.path}`,
			label: place.label,
			group: "Go to",
			keywords: ["navigate", "page", "room"],
			icon: place.icon,
			onSelect: () => navigate(place.path),
		})),
	];

	return (
		<>
			<Button
				type="button"
				variant="outline"
				size="sm"
				className="gap-2 text-muted-foreground"
				aria-label="open command palette"
				data-beui="command-palette"
				onClick={() => setOpen(true)}
			>
				Ask the Earth
				<KbdGroup>
					<Kbd>⌘</Kbd>
					<Kbd>K</Kbd>
				</KbdGroup>
			</Button>
			<BeUICommandPalette
				open={open}
				onOpenChange={setOpen}
				onQueryChange={setQuery}
				items={items}
				placeholder="Ask the Earth anything, or jump anywhere…"
				emptyMessage="Type a question and press Enter to ask ARGUS."
			/>
		</>
	);
}
