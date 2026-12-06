import { useState } from "react";
import AdminLoginForm from "./AdminLoginForm";
import SignUpForm from "./SignUpForm";
import { auth, useAdminSession } from "./useAdminSession";

function AccountForm() {
    const [showSignUp, setShowSignUp] = useState(false);

    return (
        <section>
            {showSignUp ? <SignUpForm /> : <AdminLoginForm />}

            <button type="button" onClick={() => setShowSignUp((current) => !current)}>
                {showSignUp ? "로그인 화면으로 돌아가기" : "회원가입"}
            </button>
        </section>
    );
}

export default function AdminAccount() {
    const { token, isAdmin } = useAdminSession();

    if (!token) {
        // return <AdminLoginForm />;
        return <AccountForm />;
    }

    return (
        <section>
            {isAdmin && <p>관리자로 로그인했어요.</p>}
            <button type="button" onClick={() => auth.auth.signOut()}>
                로그아웃
            </button>
        </section>
    );
}