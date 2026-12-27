const $ = id => document.getElementById(id);
let data, source = "";

const esc = s => String(s || "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mask = s => s
  .replace(/\S+@\S+\.\S+/g, "[email hidden]")
  .replace(/\+?\d[\d -]{8,}\d/g, "[phone hidden]");

async function analyze(text) {
  if (!text.trim()) return $("status").textContent = "Paste a client request first.";
  $("status").textContent = "Analyzing...";
  try {
    const res = await fetch("/api/analyze", {method: "POST", body: JSON.stringify({text: mask(text)})});
    if (!res.ok) throw new Error();
    data = await res.json();
    source = text;
    render();
    $("status").textContent = data.mode === "basic" ? "Done (basic mode, no AI)." : "Done.";
    $("results").hidden = false;
    $("results").scrollIntoView();
  } catch {
    $("status").textContent = "Analysis failed. Check the Vercel logs and try again.";
  }
}

function render() {
  const groups = [["confirmed", "✅ Confirmed"], ["unclear", "⚠️ Unclear"], ["missing", "➖ Missing"]];
  $("columns").innerHTML = groups.map(([key, title], i) => {
    const list = data.items.filter(x => x.status === key);
    $("n" + i).textContent = list.length;
    return `<div class="card"><h3>${title}</h3>${list.map(x => `<div class="item"><b>${esc(x.field)}</b><br>${esc(x.summary)}${x.quote ? `<blockquote>“${esc(x.quote)}”</blockquote>` : ""}</div>`).join("")}</div>`;
  }).join("");

  $("original").innerHTML = esc(mask(source)).replace(/\b(modern|premium|professional|soon|asap|simple|similar to [\w&]+(?: or [\w&]+)?|around ₹[\d,]*\d)/gi, "<mark>$1</mark>");
  $("questions").innerHTML = data.items.filter(x => x.question).map(x => `<li class="item">${esc(x.question)}</li>`).join("");
  $("fields").innerHTML = data.items.map(x => {
    const ok = x.status === "confirmed";
    return `<label class="${ok ? "" : "missing"}"><b>${esc(x.field)}</b><textarea rows="3" data-field="${esc(x.field)}">${ok ? esc(x.summary) : "To be confirmed"}</textarea></label>`;
  }).join("");
  $("checks").innerHTML = ["Agree on the pages and scope", "Confirm the budget and deadline", "Decide who supplies the content", "Agree on what counts as done", "Share the final brief with the client"]
    .map(t => `<div class="check"><input type="checkbox"><input type="text" value="${t}"></div>`).join("");
}

function brief() {
  const fields = [...document.querySelectorAll("[data-field]")].map(t => `${t.dataset.field}: ${t.value}`);
  const checks = [...document.querySelectorAll(".check")].map(c => `[${c.children[0].checked ? "x" : " "}] ${c.children[1].value}`);
  return `PROJECT BRIEF\n\n${fields.join("\n")}\n\nCHECKLIST\n${checks.join("\n")}`;
}

$("analyze").onclick = () => analyze($("request").value);
$("addReply").onclick = () => $("reply").value.trim() && analyze(source + "\n\nClient reply: " + $("reply").value);
$("request").oninput = () => $("count").textContent = `${$("request").value.length} / 6000`;
$("example").onclick = () => {
  $("request").value = "Hi, I want a modern e-commerce website for my clothing brand UrbanVibe.\nIt should look premium, similar to Zara or H&M.\nI need login, cart, wishlist and payment with UPI and cards.\nMy budget is around ₹30,000.\nI want it within 10–15 days.";
  $("request").oninput();
};
$("copyQ").onclick = () => navigator.clipboard.writeText([...$("questions").children].map((li, i) => `${i + 1}. ${li.textContent}`).join("\n"));
$("copyB").onclick = () => navigator.clipboard.writeText(brief());
$("download").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([brief()], {type: "text/plain"}));
  a.download = "project-brief.txt";
  a.click();
};

document.querySelectorAll("[data-hi]").forEach(el => el.dataset.en = el.textContent);
for (const lang of ["en", "hi"]) {
  $(lang).onclick = () => {
    document.querySelectorAll("[data-hi]").forEach(el => el.textContent = el.dataset[lang]);
    $("en").className = lang === "en" ? "on" : "";
    $("hi").className = lang === "hi" ? "on" : "";
  };
}
