import { useEffect, useState } from "react";
import { getEvalStatus, getSpend, type EvalStatus, type SpendLedger } from "../api";
import { Loader } from "@/components/motion/loader";
import { Sparkline } from "@/components/charts/sparkline";
import { NumberTicker } from "@/components/motion/number-ticker";
import { formatDecimal, formatNumber, timeAgo } from "@/lib/format";

/** Meta credit budget from the PRD; the spend rail aborts non-essential calls
 * as this fills, so the panel shows the same number the planner enforces. */
const CREDIT_BUDGET = 150;

function probeState(status: string | undefined): string {
	if (!status) return "";
	if (/pass|ok|green/i.test(status)) return "probe-dot--pass";
	if (/fail|red/i.test(status)) return "probe-dot--fail";
	return "probe-dot--pending";
}

function gateLabel(status: string | undefined): string {
	if (!status) return "waiting";
	if (/pass|ok|green/i.test(status)) return "gate green";
	if (/fail|red/i.test(status)) return "gate failed";
	return "probes pending";
}

/** Spend + eval: tabbed spend ledger and eval-gate probe status. */
export default function SpendEvalPanel() {
	const [spend, setSpend] = useState<SpendLedger | null>(null);
	const [evalStatus, setEvalStatus] = useState<EvalStatus | null>(null);
	const [note, setNote] = useState("");
	const [tab, setTab] = useState<"spend" | "eval">("spend");

	useEffect(() => {
		let alive = true;
		(async () => {
			try {
				const [s, e] = await Promise.all([getSpend(), getEvalStatus()]);
				if (!alive) return;
				setSpend(s);
				setEvalStatus(e);
			} catch (err) {
				if (!alive) return;
				setNote(`Spend and eval unavailable — ${err instanceof Error ? err.message : String(err)}`);
			}
		})();
		return () => {
			alive = false;
		};
	}, []);

	const probes = evalStatus?.probes;
	const familyCount = (value: unknown): number => (Array.isArray(value) ? value.length : 0);
	const precision = evalStatus
		? evalStatus.precision <= 1
			? `${Math.round(evalStatus.precision * 100)}%`
			: `${Math.round(evalStatus.precision)}%`
		: "—";
	const used = spend?.total_credits ?? 0;
	const usedPct = Math.min(100, (used / CREDIT_BUDGET) * 100);
	const calls = spend?.calls ?? [];
	const avgCost = calls.length > 0 ? used / calls.length : 0;
	const totalTokens = calls.reduce((sum, call) => sum + call.tokens_in + call.tokens_out, 0);

	return (
		<section aria-label="spend-eval" className="instrument">
			{note && <p className="note note--error">{note}</p>}

			<div className="instrument__tabs" role="tablist" aria-label="tabs">
				<button
					type="button"
					role="tab"
					aria-selected={tab === "spend"}
					className={`queue-tab${tab === "spend" ? " queue-tab--active" : ""}`}
					onClick={() => setTab("spend")}
				>
					Spend
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={tab === "eval"}
					className={`queue-tab${tab === "eval" ? " queue-tab--active" : ""}`}
					onClick={() => setTab("eval")}
				>
					Eval gate
				</button>
			</div>

			{tab === "spend" && (
				<div role="tabpanel" className="instrument__panel">
					{spend ? (
						<>
							<div className="stat-row stat-row--compact">
								<div className="stat">
									<span className="stat-label">Total credits</span>
									<span className="stat-figure stat-figure--accent" data-testid="total-credits">
										<NumberTicker value={spend.total_credits} decimals={2} startOnView={false} />
									</span>
									<span className="stat-sub">Meta Model API</span>
								</div>
								<div className="stat">
									<span className="stat-label">Calls</span>
									<span className="stat-figure">{calls.length}</span>
									<span className="stat-sub">logged</span>
								</div>
								<div className="stat">
									<span className="stat-label">Avg / call</span>
									<span className="stat-figure stat-figure--small">
										{formatDecimal(avgCost, 3)}
									</span>
									<span className="stat-sub">credits</span>
								</div>
								<div className="stat">
									<span className="stat-label">Tokens</span>
									<span className="stat-figure stat-figure--small">
										{formatNumber(totalTokens)}
									</span>
									<span className="stat-sub">in + out</span>
								</div>
							</div>

							<div className="budget">
								<div className="budget__row">
									<span className="budget__label">Credit budget</span>
									<span className="budget__value">
										{formatDecimal(used, 2)} / {CREDIT_BUDGET} credits
									</span>
								</div>
								<div className="budget__track" aria-hidden="true">
									<span className="budget__fill" style={{ width: `${Math.max(1, usedPct)}%` }} />
								</div>
								<p className="budget__note">
									{usedPct < 60
										? "Comfortable. The planner keeps replay probes on cached fixtures."
										: usedPct < 85
											? "Watch it: non-essential calls are the first thing the spend rail drops."
											: "Near the cap — only the eval gate and the live loop keep calling."}
								</p>
							</div>

							{calls.length > 0 && (
								<div className="spend-spark">
									<Sparkline
										data={calls.map((call) => call.cost_credits)}
										label="Meta credits per call"
										variant="area"
										color="var(--cool)"
										height={44}
										showDelta={false}
									/>
									<span className="stat-sub">credits per call, oldest → newest</span>
								</div>
							)}

							{calls.length > 0 ? (
								<div className="table-scroll" style={{ maxHeight: 320 }}>
									<table aria-label="table" className="data-table">
										<thead>
											<tr>
												<th>Operation</th>
												<th>Model</th>
												<th className="num">Tokens in</th>
												<th className="num">Tokens out</th>
												<th className="num">Credits</th>
												<th>When</th>
											</tr>
										</thead>
										<tbody>
											{calls.map((call) => (
												<tr key={call.id}>
													<td>{call.operation}</td>
													<td className="font-mono">{call.model}</td>
													<td className="num">{formatNumber(call.tokens_in)}</td>
													<td className="num">{formatNumber(call.tokens_out)}</td>
													<td className="num">{formatDecimal(call.cost_credits, 3)}</td>
													<td className="receipt-when">{timeAgo(call.created_at)}</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							) : (
								<div className="empty-state">
									<p className="empty-state__title">No Meta calls logged yet</p>
									<p className="empty-state__body">
										Every planner and segmentation call lands here with its token usage and
										credit cost.
									</p>
								</div>
							)}
						</>
					) : (
						!note && <Loader variant="dots" size={20} label="Loading spend" />
					)}
				</div>
			)}

			{tab === "eval" && (
				<div role="tabpanel" className="instrument__panel">
					{evalStatus ? (
						<>
							<div className="eval-hero">
								<div>
									<p className="eyebrow">Honesty gates</p>
									<h2>{gateLabel(probes?.status)}</h2>
									<p className="eval-hero__body">
										Correctness against ground truth — ONI vs NOAA, historical replays,
										false-positive abstention and zero fabrication on novel questions.
									</p>
								</div>
								<div className="eval-hero__score">
									<span className="stat-label">Precision</span>
									<span className="stat-figure stat-figure--accent" data-testid="eval-precision">
										{precision}
									</span>
									<span className="stat-sub">
										{evalStatus.hits} hits · {evalStatus.misses} misses of {evalStatus.total}
									</span>
								</div>
							</div>

							<ul className="probe-list">
								{[
									["ONI validation", "own index vs NOAA CPC over 40 years", 1, probes?.status],
									["Replay", "known events reproduced from archives", familyCount(probes?.replay), probes?.status],
									["False positive", "cloud, seasonal burn, SAR lookalike", familyCount(probes?.false_positive), probes?.status],
									["Novel question", "out-of-catalog → honest missing data", familyCount(probes?.novel_question), probes?.status],
								].map(([name, blurb, count, status]) => (
									<li key={String(name)} className="probe">
										<span
											className={`probe-dot ${probeState(status as string | undefined)}`}
											aria-hidden="true"
										/>
										<span className="probe__main">
											<span className="probe__name">{name}</span>
											<span className="probe__blurb">{blurb}</span>
										</span>
										<span className="probe__count">{count}</span>
										<span className="probe__status">
											{/pass|ok|green/i.test(String(status ?? ""))
												? "pass"
												: /fail|red/i.test(String(status ?? ""))
													? "fail"
													: "pending"}
										</span>
									</li>
								))}
							</ul>

							<p className="note">
								Run the live gate with <code>POST /api/eval/run</code>; results and spend are
								written to the same ledger shown here.
							</p>
						</>
					) : (
						!note && <Loader variant="dots" size={20} label="Loading eval" />
					)}
				</div>
			)}
		</section>
	);
}
