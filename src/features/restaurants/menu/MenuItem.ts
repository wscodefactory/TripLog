import type { CatalogTranslations } from "../../../i18n/catalogText";

export type MenuItem = CatalogTranslations & {
    id: number;
    name: string;
    price: number;
    description: string | null;
    image_url?: string | null;
};
