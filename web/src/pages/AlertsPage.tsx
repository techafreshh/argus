import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "../beui";
import { PageHeader } from "../shell/page-header";
import { AlertDetail } from "@/components/alerts/alert-detail";
import {
	approveAlert,
	isAuthError,
	listAlerts,
	listWatches,
	rejectAlert,
	type AlertItem,
	type Watch,
} from "../api";
import {
	AnimatedToastStack,
	useAnimatedToastStack,
} from "@/components/motion/animated-toast-stack";
import { formatConfidence, isAmbiguous, timeAgo } from "@/lib/format";

type StatusFilter = "queued" | "approved" | "rejected" | "all";

const FILTERS: Array<{ id: StatusFilter; label: string }> = [
	{ id: "queued", label: "Queued" },
	{ id: "approved", label: "Approved" },
	{ id: "rejected", label: "Rejected" },
	{ id: "all", label: "All" },
];

function errText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

function AlertRow({
	alert,
	watchName,
	watchTemplate,
	active,
	onSelect,
}: {
	alert: AlertItem;
	watchName: string;
	watchTemplate?: string;
	active: boolean;
	onSelect: () => void;
}) {
	const ambiguous = isAmbiguous(alert.confidence);
	const context = watchName === alert.title ? (watchTemplate ?? "watch") : watchName;
	return (
		<li>
			<button
				type="button"
				className={`alert-row${active ? " alert-row--active" : ""}`}
				data-testid={`alert-${alert.id}`}
				aria-pressed={active}
				onClick={onSelect}
			>
				<span className={`alert-dot alert-dot--${alert.status}`} aria-hidden="true" />
				<span className="alert-row__main">
					<span className="alert-row__title">{alert.title}</span>
					<span className="alert-row__meta">
						{context} · {timeAgo(alert.created_at)}
					</span>
				</span>
				<span
					className={`alert-row__conf${ambiguous ? " alert-row__conf--low" : ""}`}
					title={ambiguous ? "Ambiguity — below the 85% verification gate" : "Clears the 85% gate"}
				>
					{formatConfidence(alert.confidence)}
				</span>
			</button>
		</li>
	);
}

/** Nothing ships without a human: the approval queue is list + evidence + decision. */
export default function AlertsPage() {
	const [alerts, setAlerts] = useState<AlertItem[]>([]);
	const [watches, setWatches] = useState<Watch[]>([]);
	const [filter, setFilter] = useState<StatusFilter>("queued");
	const [query, setQuery] = useState("");
	const [selectedId, setSelectedId] = useState<string | null>(
		() => new URLSearchParams(window.location.search).get("alert"),
	);
	const [note, setNote] = useState("");
	const [failed, setFailed] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const { toasts, showToast, dismissToast } = useAnimatedToastStack({ limit: 4 });

	const refresh = useCallback(async () => {
		try {
			const [nextAlerts, nextWatches] = await Promise.all([listAlerts(), listWatches()]);
			setAlerts(nextAlerts);
			setWatches(nextWatches);
			setNote("");
			setFailed(false);
		} catch (err) {
			setNote(`Alerts unavailable — ${errText(err)}`);
			setFailed(true);
		} finally {
			setLoaded(true);
		}
	}, []);

	useEffect(() => {
		void refresh();
	}, [refresh]);

	const watchById = useMemo(() => {
		const out = new Map<string, Watch>();
		for (const watch of watches) out.set(watch.id, watch);
		return out;
	}, [watches]);

	const counts = useMemo(() => {
		const out: Record<StatusFilter, number> = {
			queued: 0,
			approved: 0,
			rejected: 0,
			all: alerts.length,
		};
		for (const alert of alerts) {
			if (alert.status === "queued") out.queued += 1;
			else if (alert.status === "approved") out.approved += 1;
			else if (alert.status === "rejected") out.rejected += 1;
		}
		return out;
	}, [alerts]);

	const visible = useMemo(() => {
		const needle = query.trim().toLowerCase();
		return alerts
			.filter((alert) => filter === "all" || alert.status === filter)
			.filter((alert) => {
				if (!needle) return true;
				const watch = watchById.get(alert.watch_id);
				return `${alert.title} ${watch?.name ?? ""} ${watch?.template ?? ""}`
					.toLowerCase()
					.includes(needle);
			})
			.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
	}, [alerts, filter, query, watchById]);

	const selected = useMemo(
		() => visible.find((alert) => alert.id === selectedId) ?? null,
		[visible, selectedId],
	);

	// Keep a live selection: the first visible alert when nothing valid is chosen.
	useEffect(() => {
		if (visible.length === 0) {
			if (selectedId) setSelectedId(null);
			return;
		}
		if (!visible.some((alert) => alert.id === selectedId)) {
			setSelectedId(visible[0].id);
		}
	}, [visible, selectedId]);

	const decide = useCallback(
		async (alert: AlertItem, kind: "approve" | "reject") => {
			try {
				if (kind === "approve") await approveAlert(alert.id);
				else await rejectAlert(alert.id);
				showToast({
					title: `${kind === "approve" ? "Approved" : "Rejected"} ${alert.id.slice(0, 8)}`,
					description: alert.title,
					status: kind === "approve" ? "success" : "info",
				});
				await refresh();
			} catch (err) {
				if (isAuthError(err)) throw err;
				showToast({
					title: "Decision failed",
					description: errText(err),
					status: "error",
				});
			}
		},
		[refresh, showToast],
	);

	const totals = counts;
	const shown = visible.length;

	return (
		<div className="page">
			<PageHeader
				title="Alerts"
				blurb="Every outbound alert queues here for approval — ambiguity surfaces as ambiguity."
			/>
			{note && (
				<p data-testid="alert-note" className={failed ? "note note--error" : "note"}>
					{note}
				</p>
			)}
			<div className="stat-row stat-row--compact" aria-label="alert counts">
				<div className="stat">
					<span className="stat-label">Queued</span>
					<span className="stat-figure stat-figure--accent">{totals.queued}</span>
					<span className="stat-sub">awaiting a human</span>
				</div>
				<div className="stat">
					<span className="stat-label">Approved</span>
					<span className="stat-figure">{totals.approved}</span>
					<span className="stat-sub">filed as reports</span>
				</div>
				<div className="stat">
					<span className="stat-label">Rejected</span>
					<span className="stat-figure">{totals.rejected}</span>
					<span className="stat-sub">kept in the ledger</span>
				</div>
				<div className="stat">
					<span className="stat-label">Ambiguous</span>
					<span className="stat-figure">
						{alerts.filter((alert) => isAmbiguous(alert.confidence)).length}
					</span>
					<span className="stat-sub">below 85%</span>
				</div>
			</div>

			<Card label="alerts">
				<section aria-label="alerts" className="queue">
					<header className="queue__head">
						<div className="queue__filters" role="tablist" aria-label="alert status filter">
							{FILTERS.map((entry) => (
								<button
									key={entry.id}
									type="button"
									role="tab"
									aria-selected={filter === entry.id}
									className={`queue-tab${filter === entry.id ? " queue-tab--active" : ""}`}
									onClick={() => setFilter(entry.id)}
								>
									{entry.label}
									<span className="queue-tab__count">{counts[entry.id]}</span>
								</button>
							))}
						</div>
						<input
							className="input queue__search"
							type="search"
							placeholder="Filter by title, watch or template"
							aria-label="filter alerts"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
						/>
					</header>

					<div className="queue__body">
						<div className="queue__list" data-beui="notification-stack" aria-label="queued-alerts">
							{!loaded ? (
								<ul className="queue__rows">
									{[0, 1, 2].map((key) => (
										<li key={key} className="skeleton skeleton--row" />
									))}
								</ul>
							) : shown === 0 ? (
								<div className="empty-state">
									<p className="empty-state__title">
										{query
											? "No alerts match that filter."
											: filter === "queued"
												? "The queue is clear."
												: `No ${filter} alerts yet.`}
									</p>
									<p className="empty-state__body">
										{filter === "queued"
											? "New alerts appear here the moment the verification rail clears them."
											: "Decisions stay in the ledger; switch filters to review them."}
									</p>
								</div>
							) : (
								<ul className="queue__rows">
									{visible.map((alert) => (
										<AlertRow
											key={alert.id}
											alert={alert}
											watchName={watchById.get(alert.watch_id)?.name ?? alert.watch_id}
											watchTemplate={watchById.get(alert.watch_id)?.template}											active={alert.id === selectedId}
											onSelect={() => {
												setSelectedId(alert.id);
												window.history.replaceState(
													null,
													"",
													`/app/alerts?alert=${encodeURIComponent(alert.id)}`,
												);
											}}
										/>
									))}
								</ul>
							)}
							{shown > 0 && (
								<p className="queue__footnote">
									{shown} of {alerts.length} alerts · 85% verification gate
								</p>
							)}
						</div>

						<div className="queue__detail">
							{selected ? (
								<AlertDetail
									alert={selected}
									watch={watchById.get(selected.watch_id)}
									onApprove={(alert) => decide(alert, "approve")}
									onReject={(alert) => decide(alert, "reject")}
								/>
							) : (
								<div className="empty-state empty-state--detail">
									<p className="empty-state__title">Select an alert</p>
									<p className="empty-state__body">
										Evidence, receipts and the approve/reject decision land here.
									</p>
								</div>
							)}
						</div>
					</div>
				</section>
			</Card>
			<AnimatedToastStack
				toasts={toasts}
				onDismiss={dismissToast}
				position="bottom-right"
				fixed
			/>
		</div>
	);
}
