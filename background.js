// background.js (MV3)
const MENU_ID = "fill-cpf";

function criarMenu() {
  // removeAll evita erro de "duplicate id" ao recarregar a extensão
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: "Preencher input com CPF",
      contexts: ["editable"]
    });
  });
}

chrome.runtime.onInstalled.addListener(criarMenu);
chrome.runtime.onStartup.addListener(criarMenu);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || tab?.id == null) return;

  const frameId = info.frameId ?? 0;
  const msg = { type: "FILL_CPF" };

  try {
    await chrome.tabs.sendMessage(tab.id, msg, { frameId });
  } catch {
    // Não há content script neste frame (aba aberta antes da instalação,
    // iframe sem injeção, etc.) -> injeta sob demanda e tenta de novo.
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, frameIds: [frameId] },
        files: ["content.js"]
      });
      await chrome.tabs.sendMessage(tab.id, msg, { frameId });
    } catch (e) {
      console.warn("Não foi possível preencher o CPF nesta página:", e);
    }
  }
});
