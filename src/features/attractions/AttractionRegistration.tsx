// import { useEffect, useState } from "react";
import { useState } from "react";
// import type { FormEvent } from "react";
// import AdminLoginForm from "../auth/AdminLoginForm";
// import { createClient } from "@supabase/supabase-js";
// import { auth, useAdminSession } from "../auth/useAdminSession";
import { useAdminSession } from "../auth/useAdminSession";
// import type { Session } from "@supabase/supabase-js";
import AttractionForm from "./AttractionForm";
import type { Attraction } from "./Attraction";
import AttractionDeleteButton from "./AttractionDeleteButton";

// const auth = createClient(
//     import.meta.env.VITE_SUPABASE_URL,
//     import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
// );

type Props = {
    initialId?:number;
    attractions: Attraction[];
    // onCreated: (attraction: Attraction) => void;
    onSaved: (attraction: Attraction) => void;
    onDeleted: (id: number) => void;
};

// export default function AttractionRegistration({ onCreated }: Props) {
export default function AttractionRegistration({ initialId, attractions, onSaved, onDeleted }: Props) {
    // const [token, setToken] = useState("");
    // const [session, setSession] = useState<Session | null>(null);
    // const token = session?.access_token ?? "";
    // const isAdmin = session !== null && session.user.id === import.meta.env.VITE_ADMIN_USER_ID;
    const { token, isAdmin } = useAdminSession();
    // const [message, setMessage] = useState("");
    const [selectedId, setSelectedId] = useState(String(initialId ?? ""));

    const selectedAttraction =
        attractions.find(attraction => String(attraction.id) === selectedId) ?? null;

    // useEffect(() => {
    //     const { data }  = auth.auth.onAuthStateChange((_event, session) => {
    //         // setToken(session?.access_token ?? "");
    //         setSession(session);
    //     });
    //     return () => data.subscription.unsubscribe();
    // }, []);

    // async function handleLogin(event: FormEvent<HTMLFormElement>) {
    //     event.preventDefault();
    //     const form = new FormData(event.currentTarget);
    //     const { error } = await auth.auth.signInWithPassword({
    //         email: String(form.get("email") ?? "").trim(),
    //         password: String(form.get("password") ?? ""),
    //     });
    //     setMessage(error ? "이메일과 비밀번호를 확인해 주세요." : "");
    // }

    // if (token && !isAdmin) {
    // if (isAdmin) {
    //     return (
    //         <section>
    //             <p>관광지 등록은 관리자만 가능합니다.</p>
    //             <button type="button" onClick={() => auth.auth.signOut()}>
    //                 로그아웃
    //             </button>
    //         </section>
    //     );
    // }

    // if (token) {
    if (!isAdmin) {
        return null;
    }

    return (
        <section className="management-card management-editor">
            <h2>{selectedAttraction ? "관광지 수정" : "새 관광지 등록"}</h2>
            {/* <AttractionForm token={token} onCreated={onCreated} /> */}

            <label className="place-editor-select">
                등록하거나 수정할 관광지
                <select
                    value={selectedId}
                    onChange={(event) => setSelectedId(event.target.value)}
                >
                    <option value="">새 관광지 등록</option>
                    {attractions.map((attraction) => (
                        <option key={attraction.id} value={String(attraction.id)}>
                            #{attraction.id} · {attraction.name}
                        </option>
                    ))}
                </select>
            </label>
            <AttractionForm
                key={selectedId}
                token={token}
                initialAttraction={selectedAttraction}
                onSaved={onSaved}
            />
            {selectedAttraction && (
                <AttractionDeleteButton
                    key={`delete-${selectedAttraction.id}`}
                    attraction={selectedAttraction}
                    token={token}
                    onDeleted={deletedId => {
                        onDeleted(deletedId);
                        setSelectedId(current => (current === String(deletedId) ? "" : current));
                    }}
                />
            )}
            {/* <button type="button" onClick={() => auth.auth.signOut()}>
                    로그아웃
                </button> */}
        </section>
    );
}

    // return (
    //     <form onSubmit={handleLogin}>
    //         <h2>장소 등록 로그인</h2>
    //         <label>이메일 <input name="email" type="email" required /></label>
    //         <label>비밀번호 <input name="password" type="password" required /></label>
    //         <button type="submit">로그인</button>
    //         <p role="status">{message}</p>   
    //     </form>
    // );
    // return <AdminLoginForm />;


