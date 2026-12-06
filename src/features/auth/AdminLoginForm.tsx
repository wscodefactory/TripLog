import { useState, type FormEvent } from "react";
import { auth } from "./useAdminSession";

export default function AdminLoginForm() {
    const [message, setMessage] = useState("");

    async function handleLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const form = new FormData(event.currentTarget);
        const { error } = await auth.auth.signInWithPassword({
            email: String(form.get("email") ?? "").trim(),
            password: String(form.get("password") ?? ""),
        });

        setMessage(error ? "이메일과 비밀번호를 확인해 주세요." : "");
    }

    return (
        <form onSubmit={handleLogin}>
            {/* <h2>관리자 로그인</h2> */}
            <h2>로그인</h2>
            
            <p>
                <label>
                    이메일 <input name="email" type="email" autoComplete="username" required />
                </label>
            </p>
            <p>
                <label>
                    비밀번호 <input name="password" type="password" autoComplete="current-password" required />
                </label>
            </p>
            <button type="submit">로그인</button>
            <p role="status">{message}</p>
        </form>
    );
}