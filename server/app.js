import { createServer as createHTTPServer } from "node:http";
import express from "express";
import { createServer as createViteServer} from "vite";

const app = express();
const host = "localhost";
const port = 3000;

const httpServer = createHTTPServer(app);

app.get("/api/health", (req, res) => {
    res.json({ ok: true });
});

app.use("/api", (req, res) => {
    res.status(404).json({ error: "Not Found" });
});

const vite = await createViteServer({
    configLoader: "runner",
    
    appType: "spa", 
    server: { 
        middlewareMode: true,
        
        hmr: { server: httpServer },
    },
});

app.use(vite.middlewares);

httpServer.listen(port, () => {
    console.log(`${port}번 포트에서 서버 실행 중`);
});