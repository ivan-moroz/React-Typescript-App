 "use client";

import type { ReactNode } from "react";
import { useI18n } from "../../i18n/I18nProvider";


type ModalProps = {
	isOpen: boolean;
	title: string;
	children: ReactNode;
	footer?: ReactNode;
	onClose: () => void;
};

export default function Modal({
	isOpen,
	title,
	children,
	footer,
	onClose,
}: ModalProps) {
	const { t } = useI18n();
	if (!isOpen) {
		return null;
	}

	return (
		<div className="modal-backdrop" role="presentation" onClick={onClose}>
			<div
				className="modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="modal-title"
				onClick={(event) => event.stopPropagation()}
			>
				<div className="modal-header">
					<h2 id="modal-title">{t(title)}</h2>
					<button
						type="button"
						aria-label={t("Close modal")}
						onClick={onClose}
					>
						<span className="material-icons" aria-hidden="true">close</span>
					</button>
				</div>
				<div className="modal-body">{children}</div>
				{footer && <div className="modal-footer">{footer}</div>}
			</div>
		</div>
	);
}
