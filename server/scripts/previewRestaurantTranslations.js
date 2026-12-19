import { supabase } from "../config/dbConnect.js";
import { prepareCatalogSave } from "../models/catalogTranslations.js";

const { data: restaurants, error } = await supabase
    .from("restaurant_catalog")
    .select("id, name, address, name_en, name_ja, address_en, address_ja")
    .in("id", [1, 2, 3, 6])
    .order("id");

if (error) {
    throw error;
}

const preview = [];

for (const restaurant of restaurants) {
    const source = {};
    const missingColumns = [];


    for (const field of ["name", "address"]) {
        const korean = restaurant[field]?.trim();
        if (!korean) continue;

        for (const lang of ["en", "ja"]) {
            const column = `${field}_${lang}`;

            if (!restaurant[column]?.trim()) {
                source[field] = korean;
                missingColumns.push(column);
            }
        }
    }

    if (missingColumns.length === 0) continue;
    
    const { columns: translated } = await prepareCatalogSave("restaurant", source);
    
    for (const column of missingColumns) {
        preview.push({
            id: restaurant.id,
            name: restaurant.name,
            column,
            translation: translated[column]
        });
    }
}

console.table(preview);
console.log(`번역 대상: ${preview.length}칸`);
