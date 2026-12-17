const STORAGE_KEY = "undertone.spaces.v1";
const spaceList = document.querySelector("#space-list");
const spaceNameDisplay = document.querySelector("#active-space-name");
const welcome = document.querySelector("#welcome");
const messages = document.querySelector("#messages");
const input = document.querySelector("#message-input");
const form = document.querySelector("#analysis-form");
const submitButton = document.querySelector("#analyze-button");
const statusMessage = document.querySelector("#status-message");
const newSpaceForm = document.querySelector("#new-space-form");

function createDefaultSpace() {
  return {
    id: crypto.randomUUID(),
    name: "My reflections",
    context: "",
    entries: [],
  };
}

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && Array.isArray(stored.spaces) && stored.spaces.length) {
      return {
        spaces: stored.spaces,
        activeSpaceId: stored.activeSpaceId || stored.spaces[0].id,
      };
    }
  } catch (error) {
    console.warn("Could not read saved Undertone spaces.", error);
    statusMessage.textContent = "Saved spaces could not be read; a new space was created.";
  }
  const firstSpace = createDefaultSpace();
  return { spaces: [firstSpace], activeSpaceId: firstSpace.id };
}

const state = loadState();

function activeSpace() {
  return state.spaces.find((space) => space.id === state.activeSpaceId) || state.spaces[0];
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error("Could not save Undertone spaces.", error);
    statusMessage.textContent = "Browser storage is unavailable; this space may not be saved.";
    return false;
  }
}

function element(tagName, className, text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderSpaces() {
  spaceList.replaceChildren();
  for (const space of state.spaces) {
    const button = element("button", `space-item${space.id === state.activeSpaceId ? " active" : ""}`);
    button.type = "button";
    button.setAttribute("aria-current", space.id === state.activeSpaceId ? "page" : "false");
    button.append(element("span", "space-icon", "◌"), element("span", "space-title", space.name));
    button.addEventListener("click", () => {
      state.activeSpaceId = space.id;
      saveState();
      render();
    });
    spaceList.append(button);
  }
}

function appendList(parent, items) {
  const list = element("ul", "result-list");
  for (const item of items) list.append(element("li", "", item));
  parent.append(list);
}

function renderAnalysis(analysis) {
  const card = element("article", "analysis-card");
  const heading = element("div", "analysis-heading");
  heading.append(
    element("div", "analysis-label", "✦  Message read"),
    element("span", "confidence", `${analysis.confidence} confidence`),
  );
  card.append(heading);

  const grid = element("div", "result-grid");
  const toneBlock = element("section", "result-block");
  toneBlock.append(element("div", "result-label", "Overall tone"));
  const toneLine = element("div", "tone-line");
  toneLine.append(
    element("span", `sentiment-pill ${analysis.sentiment}`, analysis.sentiment),
    element("span", "result-value", analysis.primary_tone),
  );
  toneBlock.append(toneLine);

  const intentBlock = element("section", "result-block");
  intentBlock.append(
    element("div", "result-label", "Likely intent"),
    element("div", "result-value", analysis.intent),
  );

  const interpretationBlock = element("section", "result-block full");
  interpretationBlock.append(
    element("div", "result-label", "What the words suggest"),
    element("div", "result-value", analysis.interpretation),
  );
  grid.append(toneBlock, intentBlock, interpretationBlock);

  if (analysis.evidence.length) {
    const evidenceBlock = element("section", "result-block full");
    evidenceBlock.append(element("div", "result-label", "Signals in the text"));
    appendList(evidenceBlock, analysis.evidence);
    grid.append(evidenceBlock);
  }

  const gapsBlock = element("section", "result-block full gaps-box");
  gapsBlock.append(element("div", "result-label", "Context to keep in mind"));
  if (analysis.context_gaps.length) {
    appendList(gapsBlock, analysis.context_gaps);
  } else {
    gapsBlock.append(element("p", "", "No major context gaps were identified."));
  }
  grid.append(gapsBlock);
  card.append(grid);
  card.append(element("p", "analysis-disclaimer", "A text-based interpretation, not a certainty about what someone thinks or feels."));
  return card;
}

function renderEntries(space) {
  messages.replaceChildren();
  for (const entry of space.entries) {
    const pair = element("article", "message-pair");
    pair.append(element("div", "user-message", entry.text));
    if (entry.analysis) pair.append(renderAnalysis(entry.analysis));
    messages.append(pair);
  }
}

function render() {
  const space = activeSpace();
  state.activeSpaceId = space.id;
  spaceNameDisplay.textContent = space.name;
  welcome.hidden = space.entries.length > 0;
  renderSpaces();
  renderEntries(space);
}

document.querySelector("#new-space-button").addEventListener("click", () => {
  newSpaceForm.hidden = !newSpaceForm.hidden;
  if (!newSpaceForm.hidden) document.querySelector("#space-name").focus();
});

document.querySelector("#cancel-space").addEventListener("click", () => {
  newSpaceForm.reset();
  newSpaceForm.hidden = true;
});

newSpaceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const nameInput = document.querySelector("#space-name");
  const contextInput = document.querySelector("#space-context");
  const space = {
    id: crypto.randomUUID(),
    name: nameInput.value.trim(),
    context: contextInput.value.trim(),
    entries: [],
  };
  if (!space.name) return;
  state.spaces.push(space);
  state.activeSpaceId = space.id;
  newSpaceForm.reset();
  newSpaceForm.hidden = true;
  statusMessage.textContent = "";
  saveState();
  render();
});

document.querySelectorAll(".example-chip").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.dataset.example;
    input.focus();
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const space = activeSpace();
  statusMessage.textContent = "";
  submitButton.disabled = true;
  submitButton.querySelector("span:first-child").textContent = "Reading…";

  const entry = { text, analysis: null };
  space.entries.push(entry);
  render();
  input.value = "";

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        space_name: space.name,
        space_context: space.context,
      }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Could not analyze this message.");
    entry.analysis = body.analysis;
    saveState();
    render();
  } catch (error) {
    space.entries = space.entries.filter((item) => item !== entry);
    statusMessage.textContent = error.message || "Analysis failed. Please try again.";
    render();
    input.value = text;
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span:first-child").textContent = "Analyze message";
    input.focus();
  }
});

render();
saveState();
