import { useEffect, useMemo, useRef, useState } from "react";
import {
	getReport,
	getReportTrace,
	listAlerts,
	listWatches,
	type AlertItem,
	type ReportCard,
	type ReportTrace,
	type Watch,
} from "../api";
import { PageHeader } from "../shell/page-header";
import { Card } from "../beui";
import { formatConfidence, hostOf, isAmbiguous, shortHash, timeAgo } from "@/lib/format";

/** One-shot count-up that ends on the exact target value. */
function CountUp({ value, format }: { value: number; format?: (v: number) => string }) {
	const [shown, setShown] = useState(0);
	const raf = useRef(0);
	useEffect(() => {
		const start = performance.now();
		const dur = 600;
		const tick = (now: number) => {
			const t = Math.min(1, (now - start) / dur);
			setShown(value * t);
			if (t < 1) {
				raf.current = requestAnimationFrame(tick);
			} else {
				setShown(value);
			}
		};
		raf.current = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf.current);
	}, [value]);
	const done = Math.abs(shown - value) < 1e-9 || shown === value;
	const current = done ? value : shown;
	return <span aria-label="number">{format ? format(current) : String(current)}</span>;
}

/** The decision log: recipe followed, every tool call, pushes, ledger. */
function DecisionLog({ reportId }: { reportId: string }) {
	const [trace, setTrace] = useState<ReportTrace | null>(null);
	const [note, setNote] = useState("");

	useEffect(() => {
		let alive = true;
		setTrace(null);
		setNote("");
		getReportTrace(reportId)
			.then((t) => {
				if (alive) setTrace(t);
			})
			.catch((err) => {
				if (alive)
					setNote(
						`Decision log unavailable — ${err instanceof Error ? err.message : String(err)}`,
					);
			});
		return () => {
			alive = false;
		};
	}, [reportId]);

	if (note) return <p className="note">{note}</p>;
	if (!trace) return <p className="note">Loading decision log…</p>;

	return (
		<section aria-label="decision-log" data-testid="decision-log" className="decision-log">
			<h4 className="eyebrow">Decision log</h4>
			{trace.route.recipe_id && (
				<p className="receipt-line">
					<b>recipe</b> {trace.route.recipe_title ?? trace.route.recipe_id} —{" "}
					{trace.route.recipe_blurb}
				</p>
			)}
			{trace.route.question && (
				<p className="receipt-line">
					<b>question</b> {trace.route.question}
				</p>
			)}
			<ol aria-label="decision-steps" className="decision-steps">
				{trace.steps.map((step, index) => (
					<li key={step.id} className="decision-step">
						<span className="decision-index">{String(index + 1).padStart(2, "0")}</span>
						<span className="decision-tool">{step.tool}</span>
						<span className="decision-meta">
							{step.source_url ? (
								<a href={step.source_url} target="_blank" rel="noreferrer">
									{hostOf(step.source_url)}
								</a>
							) : (
								"internal"
							)}{" "}
							· hash {shortHash(step.data_hash)} · {timeAgo(step.created_at)}
						</span>
					</li>
				))}
			</ol>
			{trace.deliveries.length > 0 && (
				<div className="decision-deliveries">
					<b>webhook pushes</b>
					<ul aria-label="deliveries">
						{trace.deliveries.map((d) => (
							<li key={d.id} className="receipt-line">
								channel {d.channel_id.slice(0, 8)} — {d.status}
								{d.http_status ? ` (HTTP ${d.http_status})` : ""}
								{d.error ? ` · ${d.error}` : ""}
							</li>
						))}
					</ul>
				</div>
			)}
		</section>
	);
}

function ReportBody({ card }: { card: ReportCard }) {
	const before = card.before_url || card.before_path;
	const after = card.after_url || card.after_path;
	const receipts = card.receipts ?? [];
	const ambiguous = isAmbiguous(card.confidence);

	return (
		<article aria-label="card" data-testid={`report-${card.id}`} className="report-card">
			<header className="report-card__head">
				<div>
					<p className="eyebrow">
						Graded report · {card.id.slice(0, 8)} · watch {card.watch_id.slice(0, 8)}
					</p>
					<h3>{card.headline}</h3>
				</div>
				<span className={`report-conf${ambiguous ? " report-conf--low" : ""}`}>
					{formatConfidence(card.confidence)}
				</span>
			</header>

			<div className="stat-row stat-row--compact">
				<div className="stat">
					<span className="stat-label">Area</span>
					<span className="stat-figure stat-figure--accent">
						<CountUp
							value={card.hectares}
							format={(v) => `${Math.round(v).toLocaleString("en-US")}`}
						/>
					</span>
					<span className="stat-sub">hectares</span>
				</div>
				<div className="stat">
					<span className="stat-label">Confidence</span>
					<span className="stat-figure">
						<CountUp
							value={card.confidence <= 1 ? card.confidence * 100 : card.confidence}
							format={(v) => `${Math.round(v)}%`}
						/>
					</span>
					<span className="stat-sub">{ambiguous ? "below the gate" : "graded"}</span>
				</div>
				{Object.entries(card.counts).map(([key, value]) => (
					<div className="stat" key={key}>
						<span className="stat-label">{key}</span>
						<span className="stat-figure">{String(value)}</span>
						<span className="stat-sub">count</span>
					</div>
				))}
			</div>

			<div aria-label="image-viewer" className="report-images">
				{before ? (
					<figure>
						<img src={before} alt="before" />
						<figcaption className="eyebrow">Before</figcaption>
					</figure>
				) : (
					<p className="report-image-slot">No before imagery</p>
				)}
				{after ? (
					<figure>
						<img src={after} alt="after" />
						<figcaption className="eyebrow">After</figcaption>
					</figure>
				) : (
					<p className="report-image-slot">No after imagery</p>
				)}
			</div>

			<section className="detail-section" aria-label="sources">
				<h4 className="eyebrow">Cited sources</h4>
				<ul aria-label="citations" className="citations">
					{card.sources.map((source) => (
						<li key={source} className="receipt-line">
							<b>source</b>{" "}
							<a href={source} target="_blank" rel="noreferrer">
								{hostOf(source)}
							</a>
						</li>
					))}
					{receipts.map((receipt) => (
						<li key={receipt.id} className="receipt-line">
							<b>receipt</b>{" "}
							<a href={`/app/receipts?watch=${encodeURIComponent(card.watch_id)}`}>
								{receipt.tool} · {receipt.id.slice(0, 8)}
							</a>{" "}
							hash {shortHash(receipt.data_hash)}
						</li>
					))}
				</ul>
			</section>

			<DecisionLog reportId={card.id} />
		</article>
	);
}

/** Graded reports: browse what the loop filed, then audit it down to receipts. */
export default function ReportsView() {
	const linkedId = useMemo(
		() => new URLSearchParams(window.location.search).get("report") ?? "",
		[],
	);
	const [alerts, setAlerts] = useState<AlertItem[]>([]);
	const [watches, setWatches] = useState<Watch[]>([]);
	const [selectedId, setSelectedId] = useState(linkedId);
	const [manualId, setManualId] = useState(linkedId);
	const [card, setCard] = useState<ReportCard | null>(null);
	const [note, setNote] = useState("");
	const [loading, setLoading] = useState(false);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		let alive = true;
		Promise.all([listAlerts(), listWatches()])
			.then(([nextAlerts, nextWatches]) => {
				if (!alive) return;
				setAlerts(nextAlerts);
				setWatches(nextWatches);
				const first = nextAlerts.find((alert) => alert.report_id);
				if (!linkedId && first?.report_id) setSelectedId(first.report_id);
			})
			.catch((err) => {
				if (alive)
					setNote(
						`Could not load reports — ${err instanceof Error ? err.message : String(err)}`,
					);
			})
			.finally(() => {
				if (alive) setLoaded(true);
			});
		return () => {
			alive = false;
		};
	}, [linkedId]);

	useEffect(() => {
		if (!selectedId) {
			setCard(null);
			return;
		}
		let alive = true;
		setLoading(true);
		setNote("");
		getReport(selectedId)
			.then((next) => {
				if (alive) setCard(next);
			})
			.catch((err) => {
				if (alive) {
					setCard(null);
					setNote(
						`Report unavailable — ${err instanceof Error ? err.message : String(err)}`,
					);
				}
			})
			.finally(() => {
				if (alive) setLoading(false);
			});
		return () => {
			alive = false;
		};
	}, [selectedId]);

	const watchById = useMemo(() => {
		const out = new Map<string, Watch>();
		for (const watch of watches) out.set(watch.id, watch);
		return out;
	}, [watches]);

	const reports = useMemo(
		() =>
			alerts
				.filter((alert) => Boolean(alert.report_id))
				.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
		[alerts],
	);

	const loadManual = () => {
		const id = manualId.trim();
		if (!id) return;
		setSelectedId(id);
		window.history.replaceState(null, "", `/app/reports?report=${encodeURIComponent(id)}`);
	};

	return (
		<div className="page">
			<PageHeader
				title="Reports"
				blurb="Approved alerts become graded reports — headline, figures, imagery and the full decision log."
			/>
			{note && <p className="note note--error">{note}</p>}

			<div className="browse-layout">
				<Card label="report-list">
					<section aria-label="reports" className="browse">
						<header className="browse__head browse__head--stack">
							<div>
								<p className="eyebrow">Filed by the loop</p>
								<h2>{reports.length} reports</h2>
							</div>
							<details className="manual-lookup">
								<summary>Load by id</summary>
								<div className="manual-lookup__row">
									<input
										className="input"
										aria-label="report id"
										placeholder="report id"
										value={manualId}
										onChange={(event) => setManualId(event.target.value)}
										onKeyDown={(event) => {
											if (event.key === "Enter") loadManual();
										}}
									/>
									<button type="button" className="btn btn--quiet" onClick={loadManual}>
										Load
									</button>
								</div>
							</details>
						</header>

						{!loaded ? (
							<div className="skeleton skeleton--table" />
						) : reports.length === 0 ? (
							<div className="empty-state">
								<p className="empty-state__title">No reports yet</p>
								<p className="empty-state__body">
									Approve a queued alert and its graded report lands here with citations.
								</p>
							</div>
						) : (
							<ul className="report-list">
								{reports.map((alert) => {
									const active = alert.report_id === selectedId;
									return (
										<li key={alert.id}>
											<button
												type="button"
												className={`report-list__row${active ? " report-list__row--active" : ""}`}
												aria-pressed={active}
												onClick={() => {
													setSelectedId(alert.report_id ?? "");
													setManualId(alert.report_id ?? "");
													window.history.replaceState(
														null,
														"",
														`/app/reports?report=${encodeURIComponent(alert.report_id ?? "")}`,
													);
												}}
											>
												<span className="report-list__title">{alert.title}</span>
												<span className="report-list__meta">
													{watchById.get(alert.watch_id)?.name ?? alert.watch_id} ·{" "}
													{timeAgo(alert.created_at)}
												</span>
												<span className={`report-list__conf${isAmbiguous(alert.confidence) ? " report-list__conf--low" : ""}`}>
													{formatConfidence(alert.confidence)}
												</span>
											</button>
										</li>
									);
								})}
							</ul>
						)}
					</section>
				</Card>

				<Card label="report">
					{loading ? (
						<div className="skeleton skeleton--report" />
					) : card ? (
						<ReportBody card={card} />
					) : (
						<div className="empty-state empty-state--detail">
							<p className="empty-state__title">
								{selectedId ? "Report not available" : "Select a report"}
							</p>
							<p className="empty-state__body">
								{selectedId
									? "The id was not found in this database."
									: "Pick a filed report to read its figures, imagery and decision trail."}
							</p>
						</div>
					)}
				</Card>
			</div>
		</div>
	);
}
