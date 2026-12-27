from http.server import BaseHTTPRequestHandler
import json

class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        data = json.loads(self.rfile.read(length) or "{}")

        brief = (
            f"Project: {data.get('project', '')}\n\n"
            f"Goal: {data.get('goal', '')}\n\n"
            f"Audience: {data.get('audience', '')}\n\n"
            f"Deadline: {data.get('deadline') or 'Not set'}"
        )

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"brief": brief}).encode())
