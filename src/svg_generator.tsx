// Almost Written by AI

import jetbrainsMono400 from "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff";
import jetbrainsMono600 from "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff";
import satori, { init } from "satori/standalone";
import yogaWasm from "satori/yoga.wasm";

// Workers cannot compile WebAssembly from bytes at runtime, so satori's prebuilt yoga.wasm is
// bundled as a compiled module and initialized once per isolate on first use.
let satoriReady: Promise<void> | undefined;

function ensureSatoriReady(): Promise<void> {
	satoriReady ??= init(yogaWasm).catch((error: unknown) => {
		satoriReady = undefined;
		throw error;
	});
	return satoriReady;
}

/**
 * Maximum number of entries in the bar chart and its legend, including the "Others" entry
 * that aggregates the remaining languages when there are more than this.
 */
const MAX_CHART_LANGUAGES = 10;
const OTHERS_COLOR = "#4b5563";

interface LanguageData {
	name: string;
	/** Raw byte count; bar widths use it so the segments always fill the bar despite rounding. */
	bytes: number;
	percentage: number;
	color: string;
}

interface StatsData {
	username: string;
	languages: Map<string, number>;
	width: number;
	/** Omit to size the image to its content. */
	height?: number;
}

// Language color mapping
const LANGUAGE_COLORS: Record<string, string> = {
	// Popular languages
	"Rust": "#ff6b35",
	"TypeScript": "#5fa8ff",
	"TS": "#5fa8ff",
	"Python": "#ffd43b",
	"JavaScript": "#f7df1e",
	"JS": "#f7df1e",
	"Java": "#f89820",
	"Go": "#00add8",
	"C++": "#f34b7d",
	"C": "#555555",
	"C#": "#178600",
	"Ruby": "#cc342d",
	"PHP": "#4f5d95",
	"Swift": "#ffac45",
	"Kotlin": "#a97bff",
	"Dart": "#00b4ab",
	"Scala": "#c22d40",

	// Web technologies
	"HTML": "#e34c26",
	"CSS": "#563d7c",
	"SCSS": "#c6538c",
	"Sass": "#c6538c",
	"Less": "#1d365d",
	"Vue": "#41b883",
	"React": "#61dafb",
	"Svelte": "#ff3e00",
	"Angular": "#dd0031",

	// System & Shell
	"Shell": "#89e051",
	"Bash": "#89e051",
	"PowerShell": "#012456",
	"Vim Script": "#199f4b",
	"Lua": "#000080",
	"Perl": "#0298c3",

	// Functional languages
	"Haskell": "#5e5086",
	"Elixir": "#6e4a7e",
	"Erlang": "#b83998",
	"OCaml": "#3be133",
	"F": "#b845fc",
	"Clojure": "#db5855",

	// JVM languages
	"Groovy": "#4298b8",

	// .NET languages
	"Visual Basic": "#945db7",
	"VB": "#945db7",
	"F#": "#b845fc",

	// Database & Query
	"SQL": "#e38c00",
	"PLSQL": "#dad8d8",
	"TSQL": "#e38c00",

	// Data & Config
	"JSON": "#292929",
	"YAML": "#cb171e",
	"TOML": "#9c4121",
	"XML": "#0060ac",

	// Mobile
	"Objective-C": "#438eff",
	"Objective-C++": "#6866fb",

	// Scientific & Data
	"R": "#198ce7",
	"Julia": "#a270ba",
	"MATLAB": "#e16737",

	// Other languages
	"Assembly": "#6e4c13",
	"Fortran": "#4d41b1",
	"Cobol": "#005ca5",
	"Prolog": "#74283c",
	"Lisp": "#3fb68b",
	"Scheme": "#1e4aec",
	"Racket": "#3c5caa",
	"Zig": "#ec915c",
	"Nim": "#ffc200",
	"Crystal": "#000100",
	"D": "#ba595e",
	"Pascal": "#e3f171",
	"Delphi": "#e3f171",
	"Ada": "#02f88c",
	"ActionScript": "#882b0f",
	"CoffeeScript": "#244776",
	"Elm": "#60b5cc",
	"PureScript": "#1d222d",
	"ReasonML": "#ff5847",
	"Solidity": "#aa6746",
	"WebAssembly": "#04133b",
	"Markdown": "#083fa1",
	"LaTeX": "#3d6117",
};

export async function generateSVG(data: StatsData): Promise<string> {
	await ensureSatoriReady();

	// Calculate total bytes
	const totalBytes = Array.from(data.languages.values()).reduce((sum, bytes) => sum + bytes, 0);

	// Sort languages by bytes descending
	const sortedLanguages = Array.from(data.languages.entries()).sort(([, a], [, b]) => b - a);
	const toPercentage = (bytes: number) => Math.round((bytes / totalBytes) * 100);

	// Convert to LanguageData array with percentages and colors
	const languageData: LanguageData[] = sortedLanguages.map(([name, bytes]) => ({
		name,
		bytes,
		percentage: toPercentage(bytes),
		color: LANGUAGE_COLORS[name] || "#888888", // Default gray for unknown languages
	}));

	const othersBytes = sortedLanguages.slice(MAX_CHART_LANGUAGES - 1).reduce((sum, [, bytes]) => sum + bytes, 0);
	// The bar chart and legend show the top languages, folding the rest into "Others";
	// the full list is shown below them.
	const chartData: LanguageData[] =
		languageData.length <= MAX_CHART_LANGUAGES
			? languageData
			: [
					...languageData.slice(0, MAX_CHART_LANGUAGES - 1),
					{
						name: "Others",
						bytes: othersBytes,
						percentage: toPercentage(othersBytes),
						color: OTHERS_COLOR,
					},
				];

	const svg = await satori(
		<div
			style={{
				display: "flex",
				flexDirection: "column",
				fontFamily: '"JetBrains Mono", monospace',
				background: "repeating-linear-gradient(0deg, #0b0d10, #0b0d10 2px, #0e1116 3px)",
				color: "#e6e6eb",
				padding: "16px",
				width: "100%",
				// Fill the canvas when a fixed height is requested; otherwise grow with the content.
				...(data.height !== undefined && { height: "100%" }),
				border: "1px solid #2a2f3a",
				boxShadow: "0 0 0 1px #111 inset, 0 0 30px rgba(80, 120, 255, 0.15)",
				position: "relative",
			}}
		>
			{/* Gradient overlay */}
			<div
				style={{
					position: "absolute",
					top: "0px",
					left: "0px",
					right: "0px",
					bottom: "0px",
					background: "linear-gradient(120deg, transparent 40%, rgba(120, 160, 255, 0.08), transparent 60%)",
					pointerEvents: "none",
				}}
			/>

			{/* Header */}
			<div
				style={{
					display: "flex",
					justifyContent: "space-between",
					fontSize: "11px",
					opacity: 0.8,
					marginBottom: "12px",
					position: "relative",
				}}
			>
				<span style={{ display: "flex", letterSpacing: "0.12em" }}>LANGUAGE TELEMETRY</span>
				<span style={{ display: "flex", color: "#7aa2ff" }}>NODE: {data.username.toUpperCase()}</span>
			</div>

			{/* Language chart */}
			<div
				style={{
					margin: "16px 0px",
					padding: "10px",
					border: "1px dashed #3a3f4b",
					background: "rgba(42, 47, 58, 0.2)",
					display: "flex",
					flexDirection: "column",
					gap: "10px",
					position: "relative",
				}}
			>
				{/* Bar chart */}
				<div style={{ display: "flex", position: "relative" }}>
					<div
						style={{
							display: "flex",
							height: "18px",
							border: "1px solid #2a2f3a",
							overflow: "hidden",
							flex: 1,
						}}
					>
						{chartData.map((lang, index) => (
							<div
								style={{
									// Grow proportionally to bytes (flex-basis 0) instead of rounded percentages
									flex: `${lang.bytes} 1 0px`,
									height: "100%",
									borderRight: index < chartData.length - 1 ? "1px solid #0e1116" : "none",
									position: "relative",
									background: lang.color,
									display: "flex",
								}}
							/>
						))}
					</div>
				</div>

				{/* Legend */}
				<div
					style={{
						display: "flex",
						flexWrap: "wrap",
						gap: "8px",
					}}
				>
					{chartData.map((lang) => (
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: "6px",
								fontSize: "10px",
							}}
						>
							<span
								style={{
									width: "6px",
									height: "6px",
									borderRadius: "1px",
									background: lang.color,
									display: "flex",
								}}
							/>
							<span
								style={{
									color: "#9aa0aa",
									letterSpacing: "0.1em",
									display: "flex",
								}}
							>
								{lang.name.toUpperCase()}
							</span>
							<span style={{ color: "#e6e6eb", fontWeight: 600, display: "flex" }}>{lang.percentage}%</span>
						</div>
					))}
				</div>
			</div>

			{/* Languages list */}
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					border: "1px dashed #3a3f4b",
					padding: "10px",
					position: "relative",
					width: "100%",
				}}
			>
				<div
					style={{
						display: "flex",
						fontSize: "10px",
						letterSpacing: "0.15em",
						color: "#9aa0aa",
						marginBottom: "6px",
					}}
				>
					LANGUAGES
				</div>
				<div
					style={{
						display: "flex",
						flexWrap: "wrap",
						fontSize: "13px",
						lineHeight: 1.4,
						fontWeight: 600,
					}}
				>
					{/* One unbreakable item per language so lines wrap only between names (e.g. never "C+ / +"). */}
					{languageData.map((lang, index) => (
						<span style={{ display: "flex", whiteSpace: "pre" }}>{index < languageData.length - 1 ? `${lang.name} / ` : lang.name}</span>
					))}
				</div>
				<span
					style={{
						position: "absolute",
						right: "-2px",
						bottom: "-2px",
						width: "8px",
						height: "8px",
						background: "#7aa2ff",
						opacity: 0.6,
						display: "block",
					}}
				/>
			</div>

			{/* Footer */}
			<div
				style={{
					display: "flex",
					marginTop: "12px",
					fontSize: "10px",
					color: "#6b7280",
					opacity: 0.7,
					position: "relative",
				}}
			>
				<span style={{ display: "flex" }}>{`// langchart-readme-stats inside`}</span>
			</div>
		</div>,
		{
			width: data.width,
			...(data.height !== undefined && { height: data.height }),
			fonts: [
				{
					name: "JetBrains Mono",
					data: jetbrainsMono400,
					weight: 400,
					style: "normal",
				},
				{
					name: "JetBrains Mono",
					data: jetbrainsMono600,
					weight: 600,
					style: "normal",
				},
			],
		},
	);

	return svg;
}
