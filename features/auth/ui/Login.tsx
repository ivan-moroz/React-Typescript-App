import { useI18n } from "../../../shared/i18n/I18nProvider";
import { T } from "../../../shared/i18n/I18nProvider";
import { fetchData } from "../../../shared/lib/fetchData";
import { ERROR_MESSAGES } from "../../../constants/errors";
import { FormEvent, useState } from "react";



export default function LoginPage({
	from: initialFrom,
	onNavigate,
}: {
	from?: string | null;
	onNavigate?: (href: string) => void;
} = {}) {
  const { t } = useI18n();
	const from = initialFrom ?? (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("from"));
	const returnTo =
		typeof from === "string" &&
		from.startsWith("/") &&
		!from.startsWith("//") &&
		!from.includes("\\") &&
		from.split(/[?#]/)[0] !== "/login"
			? from
			: "/";
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError("");
		setIsSubmitting(true);

		const result = await fetchData<{
			id: number;
			name: string;
			email: string;
		}>("/api/auth/login", {
			method: "POST",
			errorMessage: ERROR_MESSAGES.LOGIN_FAILED,
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, password }),
		});

		setIsSubmitting(false);
		if (!result.success) {
			setError(result.error.message);
			return;
		}
		const payload = result.data;
		sessionStorage.setItem("authenticatedUser", JSON.stringify(payload));
		if (onNavigate) onNavigate(returnTo);
		else window.location.assign(returnTo);
	};

	return (
		<main className="app login-page">
			<h1><T id={"Log in"} /></h1>
			<form onSubmit={(event) => void handleSubmit(event)}>
				<label>
					<T id={"Email"} />
					<input
						type="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						autoComplete="email"
						required
					/>
				</label>
				<label>
					<T id={"Password"} />
					<input
						type="password"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						autoComplete="current-password"
						required
					/>
				</label>
				{error && <p role="alert"><T id={error} /></p>}
				<button type="submit" disabled={isSubmitting}>
					{isSubmitting ? t("Logging in...") : t("Log in")}
				</button>
			</form>
		</main>
	);
}
