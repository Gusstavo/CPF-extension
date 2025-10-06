// background.js (MV3)
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "fill-cpf",
    title: "Preencher input com CPF", // emoji opcional
    contexts: ["editable"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "fill-cpf" && tab?.id != null) {
    chrome.tabs.sendMessage(tab.id, { type: "FILL_CPF" });
  }
});
