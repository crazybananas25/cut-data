const html = `
<div id="app">
  <div id="projectPage">
    <h1>Select Project</h1>
    <div id="projectList"></div>
  </div>

  <div id="searchPage" class="hidden">
    <h1>Search Door</h1>
    <input id="doorInput" placeholder="Enter door tag">
    <button id="searchBtn">Search</button>
    <div id="doorResults"></div>
  </div>

  <div id="noteModal" class="modal hidden">
    <div class="modal-content">
      <textarea id="noteText"></textarea>
      <button id="saveNoteBtn">Save</button>
      <button id="cancelNoteBtn">Cancel</button>
    </div>
  </div>
</div>
`;

const styles = `
<style>
.hidden { display:none; }
#app { background:#111; color:#fff; font-family:sans-serif; padding:20px; }
#projectList button { width:100%; padding:20px; margin-bottom:10px; background:#333; color:white; border:none; border-radius:10px; font-size:18px; }
#doorInput { width:100%; padding:14px; border-radius:10px; border:none; margin-bottom:20px; background:#222; color:#fff; font-size:18px; }
#searchBtn { width:100%; padding:16px; background:#3a7afe; color:white; border:none; border-radius:10px; font-size:18px; }
.hw-row { background:#1a1a1a; padding:18px; border-radius:14px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; }
.modal { position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); display:flex; justify-content:center; align-items:center; }
.modal-content { background:#222; padding:20px; border-radius:14px; width:90%; }
textarea { width:100%; height:200px; background:#111; color:white; border:none; border-radius:10px; padding:12px; }
</style>
`;

const API = "https://script.google.com/macros/s/AKfycbyEGLGjmQDuGBEjDO7uMyJwBIzuT6Qmpx3u39tHoOvGi9kPpPc4EkdGD17u-IedKlxr/exec";

class DoorApp extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    // Inject HTML + CSS
    this.shadowRoot.innerHTML = styles + html;

    this.currentProject = null;
    this.currentNoteRow = null;
  }

  connectedCallback() {
    this.loadProjects();

    this.shadowRoot.querySelector("#searchBtn")
      .addEventListener("click", () => this.loadDoor());

    this.shadowRoot.querySelector("#cancelNoteBtn")
      .addEventListener("click", () => this.closeNote());

    this.shadowRoot.querySelector("#saveNoteBtn")
      .addEventListener("click", () => this.saveNote());
  }

  async loadProjects() {
    const res = await fetch(`${API}?action=getProjects`);
    const projects = await res.json();

    const list = this.shadowRoot.querySelector("#projectList");
    list.innerHTML = "";

    projects.forEach(p => {
      const btn = document.createElement("button");
      btn.textContent = p.name;
      btn.onclick = () => {
        this.currentProject = p.sheetId;
        this.shadowRoot.querySelector("#projectPage").classList.add("hidden");
        this.shadowRoot.querySelector("#searchPage").classList.remove("hidden");
      };
      list.appendChild(btn);
    });
  }

  async loadDoor() {
    const tag = this.shadowRoot.querySelector("#doorInput").value.trim();
    if (!tag || !this.currentProject) return;

    const res = await fetch(`${API}?action=getDoor&project=${this.currentProject}&doorTag=${tag}`);
    const rows = await res.json();

    const container = this.shadowRoot.querySelector("#doorResults");
    container.innerHTML = "";

    rows.forEach(row => {
      const div = document.createElement("div");
      div.className = "hw-row";

      div.innerHTML = `
        <div>${row.HardwareModel} (Qty ${row.Qty})</div>
        <button class="installed">${row.Installed ? "Installed ✔" : "Installed"}</button>
        <button class="note">${row.Note ? "Note ✎" : "Note"}</button>
      `;

      div.querySelector(".installed").onclick = () =>
        this.toggleInstalled(row.rowIndex, row.Installed);

      div.querySelector(".note").onclick = () =>
        this.openNote(row.rowIndex, row.Note || "");

      container.appendChild(div);
    });
  }

  async toggleInstalled(rowIndex, isInstalled) {
    const status = isInstalled ? "Not started" : "TRUE";
    await fetch(`${API}?action=setInstalled&rowIndex=${rowIndex}&status=${status}`);
    this.loadDoor();
  }

  openNote(rowIndex, existingNote) {
    this.currentNoteRow = rowIndex;
    this.shadowRoot.querySelector("#noteText").value = existingNote;
    this.shadowRoot.querySelector("#noteModal").classList.remove("hidden");
  }

  closeNote() {
    this.shadowRoot.querySelector("#noteModal").classList.add("hidden");
  }

  async saveNote() {
    const text = this.shadowRoot.querySelector("#noteText").value;
    await fetch(`${API}?action=setNote&rowIndex=${this.currentNoteRow}&noteText=${encodeURIComponent(text)}`);
    this.closeNote();
    this.loadDoor();
  }
}

customElements.define("door-app", DoorApp);
