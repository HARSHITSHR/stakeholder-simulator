// Exposes only a few safe functions to the page. The page cannot touch files or Node.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("specAgent", {
  run: (agent, data) => ipcRenderer.invoke("agent:run", { agent, data }),
  status: () => ipcRenderer.invoke("ollama:status"),
  setModel: model => ipcRenderer.invoke("settings:setModel", model),
  exportPdf: (blocks, name) => ipcRenderer.invoke("export:pdf", { blocks, name }),
  exportDocx: (blocks, name) => ipcRenderer.invoke("export:docx", { blocks, name }),
  showFile: file => ipcRenderer.invoke("export:show", file)
});
