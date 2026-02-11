import {Storage} from './lib/storage.js'
import {computeCode} from "./lib/totp.js";
chrome.runtime.onInstalled.addListener(async ()=>{
    chrome.contextMenus.create({
        id: "Authenticator",           // 唯一ID
        title: "Authenticator",     // 菜单显示文字（支持 %s 占位符）
        contexts: ["editable"],  // 在哪些地方显示
        // 可选：只在特定网站显示
        // documentUrlPatterns: ["*://*.example.com/*", "*://example.com/*"]
    });
    let items = await Storage.getItems();
    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        console.log(item);
        chrome.contextMenus.create({
            id: "Authenticator-TOTP-" + i,           // 唯一ID
            parentId: 'Authenticator',
            title: item.name,     // 菜单显示文字（支持 %s 占位符）
            contexts: ["editable"],  // 在哪些地方显示
            // 可选：只在特定网站显示
            // documentUrlPatterns: ["*://*.example.com/*", "*://example.com/*"]
        });
    }
})

const reg = /^Authenticator-TOTP-(\d+)$/
// 监听菜单点击（处理逻辑）
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    // info.editable: true（因为是 editable 上下文）
    // info.selectionText: 如果有选中文本，这里是选中内容（editable 也支持 selection）
    let m = info.menuItemId.match(reg);
    let index = parseInt(m[1]);
    console.log(index);
    console.log(info.menuItemId);
    let items = await Storage.getItems();
    let item = items[index];
    let code = await computeCode(item);
    // 这里通过message，让content script往页面写
    // const activeEl = document.activeElement;
    // activeEl.value = code;

    // 发消息给 content script，让它插入
    chrome.tabs.sendMessage(tab.id, {
        action: "insertText",
        text: code
    });
});