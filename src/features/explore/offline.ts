export type OfflineStop = {name:string; time:string; notes:string[]};

function safe(value:string) {
    return value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
}

export function offlinePage(language:string,title:string,date:string,info:string,rows:OfflineStop[]) {
    return `<!doctype html><html lang="${safe(language)}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe(title)} · TripLog</title>
<style>
body{margin:auto;max-width:660px;padding:28px 20px;color:#302e3a;background:#f7f6f9;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
header{border-bottom:2px solid #574976;margin-bottom:22px}b,time{font-weight:700;color:#685a8b}
h1,h2,p{margin:6px 0}h2{font-size:1.2rem}p{white-space:pre-line}small{display:block;margin:12px 0;color:#655f74}
article{background:white;border:1px solid #e3dfec;padding:18px;border-radius:16px;margin:12px 0;break-inside:avoid}
@media print{body{background:white;padding:0}}
</style></head><body><header><b>TripLog · ${safe(date)}</b><h1>${safe(title)}</h1><small>${safe(info)}</small></header>
${rows.map((row,i)=>`<article><time>${safe(row.time)}</time><h2>${i+1}. ${safe(row.name)}</h2>${row.notes.map(n=>"<p>"+safe(n)+"</p>").join("")}</article>`).join("")}
</body></html>`;
}
