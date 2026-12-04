const WebSocket = require("ws");
const url = require("url");

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });
const rooms = new Map();

wss.on("connection", (ws, req) => {
    const { query } = url.parse(req.url, true);
    const room = (query && query.room) ? String(query.room) : "default";

    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room).add(ws);

    ws.on("message", (data, isBinary) => {
        const peers = rooms.get(room);
        if (!peers) return;
        for (const client of peers) {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(data, { binary: isBinary });
            }
        }
    });

    ws.on("close", () => {
        const peers = rooms.get(room);
        if (peers) {
            peers.delete(ws);
            if (peers.size === 0) rooms.delete(room);
        }
    });
});

console.log(`Mirror relay listening on port ${PORT}`);