const button = document.querySelector("#join");
const errorText = document.querySelector("#error");

async function joinRoom() {
  if (button.disabled) return;
  const name = document.querySelector("#name").value.trim();
  const code = document.querySelector("#code").value.toUpperCase().trim();
  errorText.textContent = "Checking whether the GTA host is online…";
  button.disabled = true;
  button.textContent = "Connecting…";

  try {
    const response = await fetch(`/api/rooms/${encodeURIComponent(code)}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 404) throw new Error("The GTA host is offline. The host must load GTA IV and press F10 first.");
      throw new Error(result.error || `The server returned error ${response.status}.`);
    }

    window.__raceSession = result;
    errorText.textContent = "Room found. Loading the 3D guest client…";
    try {
      await import("/game.js");
    } catch (rendererError) {
      console.error(rendererError);
      throw new Error("The room works, but the 3D renderer failed to load. Check that Render redeployed package v0.4.");
    }
  } catch (error) {
    errorText.textContent = error.message || "Could not connect to the room.";
    button.disabled = false;
    button.textContent = "Join GTA room";
  }
}

button.addEventListener("click", joinRoom);
document.querySelector("#code").addEventListener("keydown", (event) => {
  if (event.key === "Enter") joinRoom();
});
