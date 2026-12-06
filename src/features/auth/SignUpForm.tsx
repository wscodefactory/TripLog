import { useState, type FormEvent } from "react";
import { auth } from "./useAdminSession";

export default function SignUpForm() {
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSubmitting) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const email = String(formData.get("email") ?? "").trim();
        const password = String(formData.get("password") ?? "");
        const passwordConfirm = String(formData.get("passwordConfirm") ?? "");

        if (password !== passwordConfirm) {
            setMessage("두 비밀번호가 달라요. 다시 확인해 주세요.");
            return;
        }

        setIsSubmitting(true);
        setMessage("");

        try { 
            const { data, error } = await auth.auth.signUp({ email, password });
            
            if (error) {
                setMessage(error.message);
                return;
            }

            form.reset();
            setMessage(data.session
                ? "회원가입을 마쳤어요."
                : "입력한 이메일로 확인 메일을 보냈어요. 메일의 링크를 눌러 가입을 마쳐 주세요."
            );
        } catch {
            setMessage("서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <h2>회원가입</h2>

            <p>
                <label>
                    이메일
                    <input name="email" type="email" autoComplete="email" required />
                </label>
            </p>
            <p>
                <label>
                    비밀번호
                    <input name="password" type="password" autoComplete="new-password" required />
                </label>
            </p>
            <p>
                <label>
                    비밀번호 확인
                    <input name="passwordConfirm" type="password" autoComplete="new-password" required />
                </label>
            </p>

            <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "회원가입 중…" : "회원가입"}
            </button>
            <p role="status">{message}</p>
        </form>
    );
}
