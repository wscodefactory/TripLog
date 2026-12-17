import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../../components/ui/Icons";
import { useLanguage } from "../../i18n/useLanguage";
import type { RoutePoint } from "./RoutePointSearch";
import { useMapPin } from "./map/useMapPin";
import { observeRouteMapSize } from "./map/observeRouteMapSize";

type Props = {
    label: string;
    center: RoutePoint | null;
    onPick: (point: RoutePoint) => void;
    onCancel: () => void;
};

export default function RoutePointPicker({ label, center, onPick, onCancel }: Props) {
    const { t } = useLanguage();
    const title = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const canvas = useRef<HTMLDivElement>(null);
    const pickCenter = useRef<(() => void) | null>(null);
    const [ready, setReady] = useState(false);
    const { draft, choose, bind } = useMapPin();
    const point = draft?.point;
    const loading = draft?.loading;
    const [unavailable, setUnavailable] = useState(false);

    useEffect(() => {
        const modal = dialog.current;
        const element = canvas.current;
        if (!modal || !element) return;
        modal.showModal();
        let disposed = false;
        let disposeMap: (() => void) | undefined;
        const maps = typeof kakao === "undefined" ? undefined : kakao.maps;
        const initializing = window.setTimeout(() => setUnavailable(true), 6000);
        maps?.load(() => {
            if (disposed) return;
            window.clearTimeout(initializing);
            setUnavailable(false);
            const origin = new maps.LatLng(center?.latitude ?? 37.5665, center?.longitude ?? 126.978);
            const map = new maps.Map(element, { center: origin, level: center ? 4 : 7, keyboardShortcuts: true });
            map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);
            const unbind = bind(map);
            pickCenter.current = () => choose(map, map.getCenter() as kakao.maps.LatLng);
            const stop = observeRouteMapSize(element, map, () => {});
            disposeMap = () => {
                stop();
                unbind();
                element.replaceChildren();
            };
            setReady(true);
        });
        return () => {
            disposed = true;
            pickCenter.current = null;
            window.clearTimeout(initializing);
            disposeMap?.();
            modal.close();
        };
    }, [center, bind, choose]);

    return createPortal(
        <dialog className="point-picker" aria-labelledby={title} ref={dialog} onCancel={onCancel}>
            <header>
                <h2 id={title}>{t("pickRoutePoint", { field: label })}</h2>
                <button type="button" aria-label={t("cancel")} onClick={onCancel}><Icon name="close" /></button>
            </header>
            <div className="picker-surface">
                <div className="picker-map" ref={canvas} tabIndex={0} aria-label={t("routeMap")} />
                {ready && <button type="button" className="picker-center" onClick={() => pickCenter.current?.()}>
                    <Icon name="pin" size={16} /> {t("useMapCenter")}
                </button>}
            </div>
            <section aria-live="polite">
                <Icon name="pin" size={20} />
                <div>
                    <strong>{unavailable ? t("mapUnavailable") : loading ? t("readingAddress") :
                        point?.name ?? t("tapToChoose")}</strong>
                    {point?.road && point.lot && <small>{t("lotLabel")} {point.lot}</small>}
                    {point && !loading && !point.address && <small>{t("pinWithoutAddress")}</small>}
                </div>
            </section>
            <footer>
                <button type="button" onClick={onCancel}>{t("cancel")}</button>
                <button type="button" className="primary" disabled={!point || loading} onClick={() => point && onPick(point)}>
                    {t("confirmRoutePoint", { field: label })}
                </button>
            </footer>
        </dialog>, document.body,
    );
}
