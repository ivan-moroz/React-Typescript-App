import { useI18n } from "../../../../shared/i18n/I18nProvider";
import { T } from "../../../../shared/i18n/I18nProvider";
import Modal from "../../../../shared/ui/modal/Modal";
import type { ModalControls } from "../../../../shared/ui/modal/ModalProvider";
import type { Asset, AuthenticatedUser } from "../../model/assetHelpers";
type Props = ModalControls & {
	previewAsset: Asset;
	user: AuthenticatedUser;
	openEdit: (asset: Asset) => void;
};
export default function AssetPreviewModal({
	previewAsset,
	user,
	openEdit,
	onClose,
}: Props) {
  const { t } = useI18n();
	const previewUrl = (id: string) => `/api/assets/${id}`;
	const downloadUrl = (id: string) => `${previewUrl(id)}?download=1`;
	return (
		<Modal
			isOpen
			title={previewAsset.name ?? "Asset preview"}
			onClose={onClose}
			footer={
				previewAsset && (
					<>
						<a
							href={downloadUrl(previewAsset.id)}
							download={previewAsset.name}
						>
							<T id={"Download"} />
						</a>
						{previewAsset.userId === user.id && (
							<button
								type="button"
								onClick={() => openEdit(previewAsset)}
							>
								<T id={"Edit"} />
							</button>
						)}
						<button type="button" onClick={onClose}>
							<T id={"Close"} />
						</button>
					</>
				)
			}
		>
			{previewAsset && (
				<div className="asset-modal-content">
					{previewAsset.type.startsWith("image/") ? (
						<img
							className="asset-modal-image"
							src={previewUrl(previewAsset.id)}
							alt={previewAsset.name}
						/>
					) : previewAsset.type.startsWith("video/") ? (
						<video
							className="asset-modal-video"
							controls
							src={previewUrl(previewAsset.id)}
						>
							<T id={"Your browser cannot play this video."} />
						</video>
					) : (
						<p><T id={"Preview is unavailable for this file type."} /></p>
					)}
					<dl className="asset-preview-details">
						<dt><T id={"Asset Name"} /></dt>
						<dd>{previewAsset.name}</dd>
						<dt><T id={"Description"} /></dt>
						<dd>{previewAsset.description || "—"}</dd>
						<dt><T id={"Authorization"} /></dt>
						<dd>
							{previewAsset.authorization === "PUBLIC"
								? t("Public")
								: t("Internal")}
						</dd>
					</dl>
				</div>
			)}
		</Modal>
	);
}
