import { useI18n } from "../../../shared/i18n/I18nProvider";
import { Props } from "../model/types";

export function TodoItem({
	todo,
	onToggle,
	onAction,
}: Props) {
  const { t } = useI18n();
	return (
		<li className={`todo-item ${todo.completed ? "completed" : ""}`}>
			<label>
				<input
					type="checkbox"
					checked={todo.completed}
					onChange={() => onToggle?.(todo.id)}
				/>
				<span>{todo.text}</span>
			</label>

			<button
				aria-label={t("Remove todo")}
				onClick={() => onAction(todo.id)}
			>
				<span className="material-icons">delete</span>
			</button>
		</li>
	);
}
