import { useState, type FormEvent } from "react";
import { auth } from "./useAdminSession";
import { Icon } from "../../components/ui/Icons";
import { useLanguage } from "../../i18n/useLanguage";
import { authErrorMessage, validateAccountForm, type AccountMessage } from "./accountMessages";

type NicknameEditFormProps = {
    currentNickname: string | null;
    onSetupComplete?: () => void;
};

export default function NicknameEditForm({ currentNickname, onSetupComplete }: NicknameEditFormProps) {
    const { t } = useLanguage();
    const [message, setMessage] = useState<AccountMessage | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(!currentNickname);


    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const form = event.currentTarget;
        const issue = validateAccountForm(form);
        if (issue) {
            setMessage(issue);
            return;
        }
        const formData = new FormData(form);
        const nickname = String(formData.get("nickname") ?? "").trim();

        if (nickname === currentNickname) {
            setMessage("nicknameUnchanged");
            return;
        }

        setIsSaving(true);
        setMessage(null);

        try {
            // 로그인한 계정의 닉네임을 변경해요.
            const { error } = await auth.auth.updateUser({
                data: { nickname },
            });

            if (error) {
                setMessage(authErrorMessage(error, "authNicknameFailed"));
                return;
            }

            if (onSetupComplete) {
                onSetupComplete();
                return;
            }

            form.reset();
            setIsEditing(false);
            setMessage("nicknameChanged");
        } catch {
            setMessage("authConnectionError");
        } finally {
            setIsSaving(false);
        }
    }

    // return (
    //     <form onSubmit={handleSubmit}>
    //         <label>
    //             새 닉네임
    //             <input
    //                 name="nickname"
    //                 type="text"
    //                 autoComplete="nickname"
    //                 placeholder="변경할 닉네임"
    //                 required
    //                 disabled={isSaving}
    //             />
    //         </label>
    //         <button type="submit" disabled={isSaving}>
    //             {isSaving ? "저장 중…" : "닉네임 저장"}
    //         </button>
    //         <p role="status">{message}</p>
    //     </form>
    // );

    return (
        <div className="nickname-editor">
            {!onSetupComplete && (
                <div className="nickname-editor__row">
                    <div className="nickname-editor__identity">
                        <span>{t("nickname")}</span>
                        <strong>{currentNickname || t("nicknameUnset")}</strong>
                    </div>
                    <button
                        type="button"
                        className="pill nickname-editor__toggle"
                        aria-expanded={isEditing}
                        disabled={isSaving}
                        onClick={() => {
                            setMessage(null);
                            setIsEditing(!isEditing);
                        }}
                    >
                        <Icon name={isEditing ? "close" : "edit"} size={15} />
                        {t(isEditing ? "cancel" : "changeNickname")}
                    </button>
                </div>
            )}
            {(onSetupComplete || isEditing) && (
                <form className="nickname-editor__form" noValidate onSubmit={handleSubmit}>
                    <label>
                        {t(onSetupComplete ? "nickname" : "newNickname")}
                        <input
                            name="nickname"
                            type="text"
                            defaultValue={currentNickname ?? ""}
                            autoComplete="nickname"
                            placeholder={t("newNicknameHint")}
                            autoFocus
                            required
                            disabled={isSaving}
                        />
                    </label>
                    <button className="primary" type="submit" disabled={isSaving}>
                        <Icon name="check" size={16} />
                        {t(isSaving ? "saving" : "saveNickname")}
                    </button>
                </form>
            )}
            <p className="nickname-editor__status" role="status">{message && t(message)}</p>
        </div>
    );
}
