chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "mdv-open-options") chrome.runtime.openOptionsPage();
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    chrome.tabs.create({ url: chrome.runtime.getURL("viewer.html?welcome=1") });
  }
});
