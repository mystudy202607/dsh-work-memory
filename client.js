window.__ModuleLoader__.load({
	id: "dsh-work-memory",
	factory(require) {
		const module = { exports: {} };
		const exports = module.exports;
		const React = require("react");
		const { useEffect, useMemo, useRef, useState } = React;
		const h = React.createElement;
		const PANEL_ID = "work-memory";
		const API = "/work-memory/api";

		const CSS = `
.wm-root {
	--wm-base: var(--dsw-alias-bg-base, #fff);
	--wm-surface: var(--dsw-alias-bg-layer-1, #fff);
	--wm-soft: var(--dsw-alias-bg-layer-2, #f5f7fa);
	--wm-text: var(--dsw-alias-label-primary, #1f2328);
	--wm-muted: var(--dsw-alias-label-secondary, #667085);
	--wm-border: var(--dsw-alias-border-l2, rgba(127,127,127,.28));
	--wm-border-soft: var(--dsw-alias-border-l1, rgba(127,127,127,.16));
	--wm-accent: var(--dsw-alias-brand-primary, #4d6bfe);
	--wm-bad: var(--dsw-alias-state-error-primary, #c4320a);
	--wm-ok: var(--dsw-alias-state-success-primary, #067647);
	width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: auto;
	box-sizing: border-box; padding: 22px clamp(14px, 3vw, 36px) 30px;
	background: var(--wm-base); color: var(--wm-text); font-family: inherit; font-size: 14px; line-height: 1.55;
}
.wm-shell { max-width: 940px; margin: 0 auto; }
.wm-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
.wm-title { margin: 0; font-size: clamp(22px, 3vw, 28px); font-weight: 700; letter-spacing: -.02em; }
.wm-sub { margin: 6px 0 0; color: var(--wm-muted); font-size: 13px; }
.wm-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.wm-sync-state { color: var(--wm-muted); font-size: 12px; }
.wm-sync-error { color: var(--wm-bad); }
.wm-btn { border: 1px solid var(--wm-border); background: var(--wm-surface); color: var(--wm-text); border-radius: 10px; padding: 8px 13px; font: inherit; cursor: pointer; }
.wm-btn:hover { border-color: var(--wm-accent); }
.wm-btn:disabled { opacity: .55; cursor: default; }
.wm-btn-primary { background: var(--wm-accent); border-color: var(--wm-accent); color: #fff; font-weight: 600; }
.wm-btn-quiet { border-color: transparent; background: transparent; color: var(--wm-muted); padding: 4px 7px; }
.wm-btn-quiet:hover { color: var(--wm-bad); border-color: var(--wm-border-soft); }
.wm-tabs { display: flex; gap: 6px; border-bottom: 1px solid var(--wm-border-soft); margin-bottom: 16px; }
.wm-tab { border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--wm-muted); padding: 8px 4px; margin-right: 14px; font: inherit; font-weight: 600; cursor: pointer; }
.wm-tab-active { color: var(--wm-text); border-bottom-color: var(--wm-accent); }
.wm-tab-count { color: var(--wm-muted); font-weight: 400; margin-left: 4px; }
.wm-card { background: var(--wm-surface); border: 1px solid var(--wm-border-soft); border-radius: 14px; padding: 16px; margin-bottom: 14px; }
.wm-form-row { display: flex; gap: 10px; flex-wrap: wrap; }
.wm-label { display: block; font-size: 12px; color: var(--wm-muted); margin: 0 0 5px; }
.wm-field { flex: 1 1 200px; min-width: 0; }
.wm-input, .wm-select, .wm-textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--wm-border); border-radius: 9px; padding: 8px 10px; color: var(--wm-text); background: var(--wm-base); font: inherit; }
.wm-textarea { resize: vertical; min-height: 74px; }
.wm-form-end { display: flex; justify-content: flex-end; align-items: center; gap: 10px; margin-top: 10px; }
.wm-hint { color: var(--wm-muted); font-size: 12px; margin-right: auto; }
.wm-toolbar { display: flex; align-items: center; gap: 10px; margin: 14px 0 10px; }
.wm-toolbar .wm-input { max-width: 360px; }
.wm-list { display: grid; gap: 10px; }
.wm-memory { background: var(--wm-surface); border: 1px solid var(--wm-border-soft); border-radius: 14px; padding: 14px 16px; }
.wm-memory-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.wm-memory-title { margin: 0; font-size: 15px; font-weight: 650; }
.wm-memory-body { margin: 7px 0 0; white-space: pre-wrap; color: var(--wm-text); }
.wm-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 9px; color: var(--wm-muted); font-size: 12px; }
.wm-badge { display: inline-flex; align-items: center; border-radius: 999px; padding: 2px 7px; background: var(--wm-soft); color: var(--wm-muted); font-size: 11px; }
.wm-badge-gain { color: var(--wm-ok); }
.wm-badge-auto { color: var(--wm-accent); }
.wm-empty { color: var(--wm-muted); text-align: center; padding: 34px 14px; border: 1px dashed var(--wm-border); border-radius: 14px; }
.wm-error { border: 1px solid color-mix(in srgb, var(--wm-bad) 35%, transparent); background: color-mix(in srgb, var(--wm-bad) 7%, var(--wm-base)); color: var(--wm-bad); border-radius: 10px; padding: 9px 12px; margin-bottom: 12px; }
.wm-loading { color: var(--wm-muted); padding: 40px 0; text-align: center; }
.wm-video { background: var(--wm-surface); border: 1px solid var(--wm-border-soft); border-radius: 14px; padding: 13px 15px; }
.wm-video-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.wm-video-title { margin: 0; font-size: 15px; font-weight: 650; line-height: 1.4; }
.wm-video-title a { color: var(--wm-text); text-decoration: none; }
.wm-video-title a:hover { color: var(--wm-accent); text-decoration: underline; }
.wm-video-id { color: var(--wm-muted); font-size: 12px; white-space: nowrap; padding-top: 2px; }
.wm-video-desc { margin: 6px 0 0; color: var(--wm-muted); font-size: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.wm-video-stats { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; color: var(--wm-muted); font-size: 12px; }
.wm-video-tags { margin-top: 7px; color: var(--wm-muted); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wm-shell :focus-visible { outline: 2px solid var(--wm-accent); outline-offset: 2px; }
@media (max-width: 620px) {
	.wm-root { padding: 16px 12px 24px; }
	.wm-head { align-items: stretch; }
	.wm-actions { justify-content: space-between; }
	.wm-toolbar { align-items: stretch; flex-direction: column; }
	.wm-toolbar .wm-input { max-width: none; }
	.wm-video-title { font-size: 14px; }
}
`;

		async function request(url, options) {
			const response = await fetch(url, { cache: "no-store", ...options });
			const data = await response.json().catch(() => null);
			if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`);
			return data;
		}

		const getState = () => request(`${API}/state`);
		const post = (path, body) =>
			request(`${API}/${path}`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body),
			});

		function fmtTime(value) {
			if (!value) return "未知时间";
			const date = new Date(typeof value === "number" ? value * 1000 : value);
			if (Number.isNaN(date.getTime())) return "未知时间";
			return date.toLocaleString("zh-CN", { hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
		}

		function fmtDuration(seconds) {
			const safe = Math.max(0, Number(seconds) || 0);
			if (!safe) return "—";
			if (safe >= 3600) return `${Math.floor(safe / 3600)}:${String(Math.floor((safe % 3600) / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
			return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
		}

		function WorkMemoryPanel() {
			const [state, setState] = useState(null);
			const [loading, setLoading] = useState(true);
			const [error, setError] = useState("");
			const [tab, setTab] = useState("memories");
			const [query, setQuery] = useState("");
			const [kind, setKind] = useState("task");
			const [title, setTitle] = useState("");
			const [body, setBody] = useState("");
			const [saving, setSaving] = useState(false);
			const [syncing, setSyncing] = useState(false);
			const autoSynced = useRef(false);

			async function refresh(silent = false) {
				if (!silent) {
					setLoading(true);
					setError("");
				}
				try {
					const data = await getState();
					setState(data.state);
				} catch (err) {
					if (!silent) setError(err instanceof Error ? err.message : String(err));
				} finally {
					if (!silent) setLoading(false);
				}
			}

			async function syncBilibili() {
				setSyncing(true);
				setError("");
				try {
					const data = await post("sync", {});
					setState(data.state);
				} catch (err) {
					setError(err instanceof Error ? err.message : String(err));
					await refresh();
				} finally {
					setSyncing(false);
				}
			}

			useEffect(() => {
				void refresh();
				const timer = setInterval(() => {
					if (document.visibilityState === "visible") void refresh(true);
				}, 5000);
				return () => clearInterval(timer);
			}, []);

			useEffect(() => {
				if (state && state.artifacts.length === 0 && !state.syncedAt && !autoSynced.current) {
					autoSynced.current = true;
					void syncBilibili();
				}
			}, [state]);

			async function saveMemory() {
				if (!title.trim() || !body.trim()) {
					setError("标题和内容都要填写");
					return;
				}
				setSaving(true);
				setError("");
				try {
					const data = await post("save", { kind, title, body });
					setState(data.state);
					setTitle("");
					setBody("");
					setKind("task");
				} catch (err) {
					setError(err instanceof Error ? err.message : String(err));
				} finally {
					setSaving(false);
				}
			}

			async function removeMemory(id) {
				if (!window.confirm("删除这条记录？")) return;
				setError("");
				try {
					const data = await post("delete", { id });
					setState(data.state);
				} catch (err) {
					setError(err instanceof Error ? err.message : String(err));
				}
			}

			const normalizedQuery = query.trim().toLowerCase();
			const memories = useMemo(() => {
				const list = state?.memories ?? [];
				if (!normalizedQuery) return list;
				return list.filter((item) =>
					`${item.title}\n${item.body}`.toLowerCase().includes(normalizedQuery));
			}, [state, normalizedQuery]);
			const artifacts = useMemo(() => {
				const list = state?.artifacts ?? [];
				if (!normalizedQuery) return list;
				return list.filter((item) =>
					`${item.title}\n${item.bvid}\n${item.tags ?? ""}`.toLowerCase().includes(normalizedQuery));
			}, [state, normalizedQuery]);

			if (loading && !state) {
				return h("div", { className: "wm-root" }, h("div", { className: "wm-shell" }, h("div", { className: "wm-loading" }, "读取工作记忆…")));
			}

			const syncLabel = syncing ? "同步中…" : "同步 B 站";
			const synced = state?.syncedAt ? `上次同步 ${fmtTime(state.syncedAt)}` : "尚未同步";
			const syncError = state?.lastSyncError;
			const autoError = state?.lastAutoError;

			return h("div", { className: "wm-root" },
				h("div", { className: "wm-shell" },
					h("header", { className: "wm-head" },
						h("div", null,
							h("h1", { className: "wm-title" }, "工作记忆"),
							h("p", { className: "wm-sub" }, "任务完成后自动提炼；B站成果自动同步；数据保存在本机。")
						),
						h("div", { className: "wm-actions" },
							h("span", { className: "wm-sync-state" + (syncError ? " wm-sync-error" : "") },
								syncError ? `同步失败：${syncError}` : synced
							),
							h("button", { type: "button", className: "wm-btn", onClick: () => void refresh(), disabled: loading || syncing }, "刷新"),
							h("button", { type: "button", className: "wm-btn wm-btn-primary", onClick: () => void syncBilibili(), disabled: syncing }, syncLabel)
						)
					),
					error ? h("div", { className: "wm-error", role: "alert" }, error) : null,
					autoError ? h("div", { className: "wm-error", role: "alert" }, `自动提炼失败：${autoError}`) : null,
					h("div", { className: "wm-tabs" },
						h("button", { type: "button", className: "wm-tab" + (tab === "memories" ? " wm-tab-active" : ""), onClick: () => setTab("memories") },
							"记忆", h("span", { className: "wm-tab-count" }, String(state?.memories?.length ?? 0))
						),
						h("button", { type: "button", className: "wm-tab" + (tab === "artifacts" ? " wm-tab-active" : ""), onClick: () => setTab("artifacts") },
							"B站成果", h("span", { className: "wm-tab-count" }, String(state?.artifacts?.length ?? 0))
						)
					),
					tab === "memories" ? h(React.Fragment, null,
						h("div", { className: "wm-card" },
							h("div", { className: "wm-form-row" },
								h("div", { className: "wm-field", style: { flex: "0 1 150px" } },
									h("label", { className: "wm-label", htmlFor: "wm-kind" }, "类型"),
									h("select", { id: "wm-kind", className: "wm-select", value: kind, onChange: (event) => setKind(event.target.value) },
										h("option", { value: "task" }, "任务纪要"),
										h("option", { value: "session" }, "会话纪要"),
										h("option", { value: "gain" }, "工作收获")
									)
								),
								h("div", { className: "wm-field" },
									h("label", { className: "wm-label", htmlFor: "wm-title" }, "标题"),
									h("input", { id: "wm-title", className: "wm-input", value: title, maxLength: 200, onChange: (event) => setTitle(event.target.value), placeholder: "例如：B站上传流程/601 频控的处理" })
								)
							),
							h("div", { className: "wm-field", style: { marginTop: 10 } },
								h("label", { className: "wm-label", htmlFor: "wm-body" }, "内容"),
								h("textarea", { id: "wm-body", className: "wm-textarea", value: body, maxLength: 5000, onChange: (event) => setBody(event.target.value), placeholder: "记下这个会话的精炼结论或下一次能复用的做法…" })
							),
							h("div", { className: "wm-form-end" },
								h("span", { className: "wm-hint" }, "任务完成后会自动出现在下方；这里只用于手动补记或修正。"),
								h("button", { type: "button", className: "wm-btn wm-btn-primary", onClick: () => void saveMemory(), disabled: saving }, saving ? "保存中…" : "保存记忆")
							)
						),
						h("div", { className: "wm-toolbar" },
							h("input", { className: "wm-input", type: "search", value: query, onChange: (event) => setQuery(event.target.value), placeholder: "搜索标题或内容…", "aria-label": "搜索工作记忆" })
						),
						memories.length === 0
							? h("div", { className: "wm-empty" }, state?.memories?.length ? "没有匹配的记录" : "还没有记录。完成一个任务后会自动出现；也可以手动补记。")
							: h("div", { className: "wm-list" },
								memories.map((item) =>
									h("article", { className: "wm-memory", key: item.id },
										h("div", { className: "wm-memory-head" },
											h("div", null,
												h("span", { className: "wm-badge" + (item.kind === "gain" ? " wm-badge-gain" : item.kind === "task" ? " wm-badge-auto" : "") }, item.kind === "gain" ? "工作收获" : item.kind === "task" ? "任务纪要" : "会话纪要"),
												item.source === "auto" ? h("span", { className: "wm-badge wm-badge-auto", style: { marginLeft: 6 } }, "自动提炼") : null,
												h("h2", { className: "wm-memory-title", style: { marginTop: 6 } }, item.title)
											),
											h("button", { type: "button", className: "wm-btn wm-btn-quiet", onClick: () => void removeMemory(item.id) }, "删除")
										),
										h("p", { className: "wm-memory-body" }, item.body),
										h("div", { className: "wm-meta" }, h("span", null, fmtTime(item.createdAt)))
									)
								)
							)
					) : h(React.Fragment, null,
						h("div", { className: "wm-toolbar" },
							h("input", { className: "wm-input", type: "search", value: query, onChange: (event) => setQuery(event.target.value), placeholder: "搜索标题、BVID 或标签…", "aria-label": "搜索 B 站成果" })
						),
						artifacts.length === 0
							? h("div", { className: "wm-empty" }, syncing ? "正在从 B 站同步历史视频…" : "还没有 B 站成果。点右上角「同步 B 站」导入历史视频。")
							: h("div", { className: "wm-list" },
								artifacts.map((item) =>
									h("article", { className: "wm-video", key: item.bvid },
										h("div", { className: "wm-video-top" },
											h("h2", { className: "wm-video-title" },
												h("a", { href: `https://www.bilibili.com/video/${item.bvid}`, target: "_blank", rel: "noopener noreferrer" }, item.title || "未命名视频")
											),
											h("span", { className: "wm-video-id" }, item.bvid)
										),
										item.desc ? h("p", { className: "wm-video-desc" }, item.desc) : null,
										h("div", { className: "wm-video-stats" },
											h("span", null, fmtTime(item.ctime)),
											h("span", null, `时长 ${fmtDuration(item.duration)}`),
											h("span", null, item.stateDesc || (item.state === 0 ? "开放浏览" : "状态未知")),
											item.stat ? h("span", null, `播放 ${item.stat.view ?? 0}`) : null,
											item.stat ? h("span", null, `点赞 ${item.stat.like ?? 0}`) : null
										),
										item.tags ? h("div", { className: "wm-video-tags" }, item.tags) : null
									)
								)
							)
					)
				)
			);
		}

		function WorkMemoryIcon({ size = 18, active = false } = {}) {
			return h("svg", { viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor", strokeWidth: active ? 1.9 : 1.55, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
				h("path", { d: "M6.2 3.8h9.3a2.7 2.7 0 0 1 2.7 2.7v13.7l-5.1-3.1-5.1 3.1V6.5a2.7 2.7 0 0 1 2.7-2.7Z" }),
				h("path", { d: "M9.4 8.3h4.7M9.4 11.5h3.1" })
			);
		}

		function apply(ctx) {
			try {
				ctx.effect(() => {
					const old = document.getElementById("work-memory-styles");
					if (old) old.remove();
					const style = document.createElement("style");
					style.id = "work-memory-styles";
					style.textContent = CSS;
					document.head.appendChild(style);
					return () => style.remove();
				}, "work-memory: styles");
			} catch (error) {
				console.error("[work-memory] style injection failed", error);
			}

			try {
				ctx.slots.inject("main", () => ctx.slots.register({
					name: "main",
					key: PANEL_ID
				}, WorkMemoryPanel));
			} catch (error) {
				console.error("[work-memory] main panel registration failed", error);
			}

			try {
				ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
					name: "sidebar.panellist",
					id: PANEL_ID,
					order: 40,
					label: () => "工作记忆"
				}, WorkMemoryIcon));
			} catch (error) {
				console.error("[work-memory] sidebar entry registration failed", error);
			}
		}

		exports.PANEL_ID = PANEL_ID;
		exports.apply = apply;
		exports.inject = ["slots"];
		return exports;
	}
});
