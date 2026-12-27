const form = document.getElementById("briefForm");
const result = document.getElementById("result");
const output = document.getElementById("output");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const data = {};
  for (const id of ["project", "goal", "audience", "deadline"]) {
    data[id] = document.getElementById(id).value.trim();
  }

  try {
    const response = await fetch("/api/brief", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error("Request failed");
    output.textContent = (await response.json()).brief;
  } catch (error) {
    output.textContent = "Could not create the brief. Please try again.";
  }

  result.hidden = false;
});

document.getElementById("copyBtn").addEventListener("click", () => {
  navigator.clipboard.writeText(output.textContent);
});
