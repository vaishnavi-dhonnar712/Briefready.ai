from http.server import BaseHTTPRequestHandler
from urllib.request import Request, urlopen
import json, os, re

# field: (keywords, question)
FIELDS = {
    "Project goal": (r"website|app|logo|वेबसाइट", "What is the main goal of this project?"),
    "Pages": (r"pages?\b|पेज", "Which pages should be included?"),
    "Features": (r"login|cart|wishlist|dashboard|search|form", "Which features are required?"),
    "Deadline": (r"\bdays?\b|week|month|deadline|asap|दिन", "What is the exact deadline?"),
    "Budget": (r"budget|₹|\brs\b|बजट", "What is your budget?"),
    "Payments": (r"payment|upi|cards?\b|भुगतान", "Which payment methods and gateway do you want?"),
    "Content owner": (r"content|photos|images", "Who will provide the text and images?"),
    "Definition of done": (r"sign.?off|approv|done when", "What must work before sign-off, and who approves?"),
    "Visual style": (r"design|look|modern|premium|colou?r", "Do you have brand colours or reference designs?"),
}

def basic(text):
    lines = [s.strip() for s in re.split(r"[\n.!?।]+", text) if s.strip()]
    items = []
    for field, (words, question) in FIELDS.items():
        quote = next((s for s in lines if re.search(words, s, re.I)), "")
        vague = re.search(r"around|soon|asap|modern|premium|similar|not sure", quote, re.I)
        status = "missing" if not quote else "unclear" if vague else "confirmed"
        items.append({"field": field, "status": status, "quote": quote,
                      "summary": quote or "Not mentioned in the messages.",
                      "question": "" if status == "confirmed" else question})
    return {"mode": "basic", "items": items}

def ai(text, key, model):
    prompt = (
        "Analyze this client request for a freelancer. Return JSON {\"items\": [...]} with one item "
        f"for each of these fields: {', '.join(FIELDS)}. Each item has field, status "
        "(confirmed, unclear or missing), summary, quote (exact client words or empty) and "
        "question (empty if confirmed). Never invent details.\n\n" + text
    )
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json"}}
    req = Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": key})
    with urlopen(req, timeout=30) as res:
        out = json.load(res)
    result = json.loads(out["candidates"][0]["content"]["parts"][0]["text"])
    return {"mode": "ai", "items": result["items"]}

class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        text = json.loads(self.rfile.read(length) or "{}").get("text", "")[:12000]
        key, model = os.getenv("GEMINI_API_KEY"), os.getenv("GEMINI_MODEL")
        try:
            result = ai(text, key, model) if key and model else basic(text)
        except Exception as error:
            print(error)
            result = basic(text)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())
