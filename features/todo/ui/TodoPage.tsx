import { T } from "../../../shared/i18n/I18nProvider";
import ToDo from "./ToDo";

export default function ToDoPage() {
	return (
		<div className="app">
			<h1><T id={"ToDo List"} /></h1>
			<ToDo />
		</div>
	);
}
