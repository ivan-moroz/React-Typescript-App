import { T } from "../../../shared/i18n/I18nProvider";
import Calculator from "./Calculator";

export default function CalculatorPage() {
	return (
		<div className="app">
			<h1><T id={"Calculator"} /></h1>
			<Calculator />
		</div>
	);
}
