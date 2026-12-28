"use client";
import { useI18n } from "../../../shared/i18n/I18nProvider";

import { useReducer } from "react";
import { initialState, reducer } from "../model/reducer";
import { ActionType, BinaryOperation, UnaryOperation } from "../model/types";

const numbers = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"];
const operations: { label: string; operation: BinaryOperation }[] = [
	{ label: "+", operation: "+" },
	{ label: "−", operation: "-" },
	{ label: "×", operation: "*" },
	{ label: "÷", operation: "/" },
	{ label: "%", operation: "%" },
	{ label: "xʸ", operation: "^" },
];
const unaryOperations: { label: string; operation: UnaryOperation }[] = [
	{ label: "√x", operation: "sqrt" },
	{ label: "sin", operation: "sin" },
	{ label: "cos", operation: "cos" },
	{ label: "tan", operation: "tan" },
	{ label: "log", operation: "log" },
];

export default function Calculator() {
  const { t } = useI18n();
	const [state, dispatch] = useReducer(reducer, initialState);

	return (
		<section className="calculator" aria-label={t("Calculator")}>
			<output className="display" aria-live="polite" aria-label={t("Display")}>
				{state.display || "0"}
			</output>
			<div className="calculator-toolbar">
				<button
					type="button"
					className="angle-mode"
					aria-label={`Angle mode: ${state.angleMode === "DEG" ? "degrees" : "radians"}; switch mode`}
					title={t("Switch between degrees and radians")}
					onClick={() => dispatch({ type: ActionType.TOGGLE_ANGLE_MODE })}
				>
					{state.angleMode}
				</button>
				<button
					type="button"
					aria-label={t("Delete last digit")}
					title={t("Delete last digit")}
					onClick={() => dispatch({ type: ActionType.BACKSPACE })}
				>
					<span className="material-icons" aria-hidden="true">
						backspace
					</span>
				</button>
				<button
					type="button"
					aria-label={t("Change sign")}
					title={t("Change sign")}
					onClick={() => dispatch({ type: ActionType.TOGGLE_SIGN })}
				>
					±
				</button>
				<button
					type="button"
					className="clear"
					aria-label={t("Clear calculator")}
					onClick={() => dispatch({ type: ActionType.CLEAR })}
				>
					C
				</button>
			</div>
			<div className="scientific-buttons" aria-label={t("Scientific functions")}>
				{unaryOperations.map(({ label, operation }) => (
					<button
						type="button"
						key={operation}
						aria-label={
							operation === "sqrt"
								? "Square root"
								: operation === "log"
									? "Base-10 logarithm"
									: operation
						}
						title={operation === "log" ? "Base-10 logarithm" : undefined}
						onClick={() =>
							dispatch({ type: ActionType.APPLY_UNARY, payload: operation })
						}
					>
						{label}
					</button>
				))}
			</div>
			<div className="keypad">
				<div className="numbers">
					{numbers.map((number) => (
						<button
							type="button"
							key={number}
							onClick={() =>
								dispatch({ type: ActionType.ADD_NUMBER, payload: number })
							}
						>
							{number}
						</button>
					))}
					<button
						type="button"
						className="decimal"
						aria-label={t("Decimal point")}
						onClick={() => dispatch({ type: ActionType.ADD_NUMBER, payload: "." })}
					>
						.
					</button>
				</div>
				<div className="operations">
					{operations.map(({ label, operation }) => (
						<button
							type="button"
							key={operation}
							aria-label={operation === "^" ? "Power" : `Operation ${label}`}
							onClick={() =>
								dispatch({ type: ActionType.SET_OPERATION, payload: operation })
							}
						>
							{label}
						</button>
					))}
					<button
						type="button"
						className="calculate"
						aria-label={t("Calculate")}
						onClick={() => dispatch({ type: ActionType.CALCULATE })}
					>
						=
					</button>
				</div>
			</div>
		</section>
	);
}
