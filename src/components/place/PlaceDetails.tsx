import PlaceMap, { type MappedPlace } from "./PlaceMap";

type PlaceDetailsProps = {
    place: MappedPlace & {
        region: string | null;
        image_url: string | null;
        description: string | null;
        phone: string | null;
    }
}

export default function PlaceDetails({ place }: PlaceDetailsProps) {
    const { name, region, image_url, description, phone } = place;

    return (
        <>
            {image_url && (
                <img
                    src={image_url}
                    alt={`${name} 대표 사진`}
                    style={{ maxWidth: "100%", height: "auto" }}
                />
            )}
            <dl>
                {region && (
                    <>
                        <dt>지역</dt>
                        <dd>{region}</dd>
                    </>
                )}
                <dt>장소 소개</dt>
                <dd>{description ?? "등록된 소개글이 없어요."}</dd>
                <dt>전화번호</dt>
                <dd>{phone ?? "등록된 전화번호가 없어요."}</dd>
            </dl>
            <PlaceMap
                key={JSON.stringify([place.name, place.address, place.latitude, place.longitude])}
                place={place}
            />
        </>
        
    );
}
