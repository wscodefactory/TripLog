import {getBearerToken} from "../utils/requestParams.js";

export function requireAdmin(auth,adminId){
    return async (req,res,next)=>{
        res.set("Cache-Control","private, no-store");
        const token=getBearerToken(req);
        if (!token) return res.status(401).json({message:"로그인해 주세요."});
        try {
            const {data,error}=await auth.getUser(token);
            if (error || !data?.user) return res.status(401).json({message:"다시 로그인해 주세요."});
            if (!adminId || data.user.id!==adminId) return res.status(403).json({message:"관리자 권한이 필요해요."});
            return next();
        } catch {
            return res.status(503).json({message:"권한을 확인할 수 없어요."});
        }
    };
}

export async function popularity(_req,res) {
    try {
        const {supabaseAdmin}=await import("../config/supabaseAdmin.js");
        const {data,error}=await supabaseAdmin.from("catalog_popularity").select("metric,key,label,n").order("n",{ascending:false});
        if (error) throw error;
        return res.json(data);
    } catch {
        return res.status(503).json({message:"집계 결과를 가져오지 못했어요."});
    }
}
