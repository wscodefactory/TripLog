export function observeRouteMapSize(container: HTMLElement, map: kakao.maps.Map, fit: () => void) {
    let width = container.clientWidth;
    let height = container.clientHeight;
    const observer = new ResizeObserver(() => {
        const nextWidth = container.clientWidth;
        const nextHeight = container.clientHeight;
        if (!nextWidth || !nextHeight || (width === nextWidth && height === nextHeight)) return;
        width = nextWidth;
        height = nextHeight;
        map.relayout();
        fit();
    });
    observer.observe(container);
    return () => observer.disconnect();
}
