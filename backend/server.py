import json
import os
import ssl
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OPGG_DATA_PATH = ROOT / "app" / "data" / "opgg-data.json"


def load_local_dataset():
    with OPGG_DATA_PATH.open(encoding="utf-8") as handle:
        return json.load(handle)


def fetch_json(url, headers=None, allow_insecure=False):
    request = urllib.request.Request(url, headers=headers or {})
    context = None
    if allow_insecure:
        context = ssl._create_unverified_context()
    with urllib.request.urlopen(request, context=context, timeout=5) as response:
        return json.loads(response.read().decode("utf-8"))


def normalize_dataset(dataset, champion=None):
    champions = dataset.get("champions", {})
    if champion:
        champion_data = champions.get(champion)
        if champion_data:
            return {"version": dataset.get("version", "unknown"), "champions": {champion: champion_data}}
        return {"version": dataset.get("version", "unknown"), "champions": {}}
    return dataset


def summarize_live_data(data):
    if not data:
        return {}
    active_player = data.get("activePlayer") or {}
    return {
        "champion": active_player.get("championName"),
        "currentGold": active_player.get("currentGold"),
        "gameTime": data.get("gameData", {}).get("gameTime"),
    }


def build_recommendation(dataset, champion, enemy, threat):
    champion_data = dataset.get("champions", {}).get(champion)
    if not champion_data:
        return {
            "nextItems": ["Filo infinito", "Cañón de fuego rápido", "Sanguinaria"],
            "reason": "No hay datos del campeón; se usa una build genérica.",
            "confidence": 60,
            "itemReasons": {},
            "runes": None,
            "enemyAdvice": None,
            "changeReason": "Se mantiene una build segura por falta de datos.",
        }

    build = champion_data.get("builds", {}).get(threat) or champion_data.get("builds", {}).get("armor", [])
    threat_reason = champion_data.get("threatReasons", {}).get(
        threat, "Se ajusta la prioridad por cambios en la partida."
    )
    enemy_tips = champion_data.get("enemyTips", {}).get(enemy)
    return {
        "nextItems": build,
        "reason": f"IA ajusta la prioridad según {threat} y mantiene ítems bloqueados.",
        "confidence": 84 if threat == "armor" else 79,
        "itemReasons": champion_data.get("itemReasons", {}),
        "runes": champion_data.get("runes"),
        "enemyAdvice": enemy_tips,
        "changeReason": threat_reason,
    }


class Handler(BaseHTTPRequestHandler):
    def _send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/opgg":
            self.handle_opgg(parsed.query)
            return
        if parsed.path == "/api/live":
            self.handle_live()
            return
        if parsed.path == "/api/recommendations":
            self.handle_recommendations(parsed.query)
            return
        self._send_json({"error": "Ruta no encontrada."}, status=404)

    def handle_opgg(self, query):
        params = urllib.parse.parse_qs(query)
        champion = params.get("champion", [None])[0]
        source_url = os.environ.get("OPGG_SOURCE_URL")
        token = os.environ.get("OPGG_SOURCE_TOKEN")
        dataset = None
        if source_url:
            headers = {}
            if token:
                headers["Authorization"] = f"Bearer {token}"
            try:
                dataset = fetch_json(source_url, headers=headers)
            except Exception:
                dataset = None
        if dataset is None:
            dataset = load_local_dataset()
        normalized = normalize_dataset(dataset, champion=champion)
        self._send_json({"source": "proxy", "data": normalized})

    def handle_live(self):
        try:
            data = fetch_json(
                "https://127.0.0.1:2999/liveclientdata/allgamedata",
                allow_insecure=True,
            )
            summary = summarize_live_data(data)
            self._send_json({"available": True, "data": data, "summary": summary})
        except Exception as error:
            self._send_json({"available": False, "error": str(error)})

    def handle_recommendations(self, query):
        params = urllib.parse.parse_qs(query)
        champion = params.get("champion", ["Kai'Sa"])[0]
        enemy = params.get("enemy", ["Caitlyn"])[0]
        threat = params.get("threat", ["armor"])[0]
        dataset = load_local_dataset()
        recommendation = build_recommendation(dataset, champion, enemy, threat)
        self._send_json(recommendation)


def main():
    port = int(os.environ.get("PORT", "3001"))
    server = HTTPServer(("0.0.0.0", port), Handler)
    print(f"Backend activo en http://localhost:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
