chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "insertText") {
        const activeEl = document.activeElement;

        // 确保是可编辑元素
        if (!activeEl || !(
            activeEl.tagName === "INPUT" ||
            activeEl.tagName === "TEXTAREA" ||
            activeEl.isContentEditable
        )) {
            console.warn("没有聚焦的可编辑元素");
            return;
        }

        const text = message.text || "";

        if (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA") {
            // input / textarea
            const start = activeEl.selectionStart;
            const end = activeEl.selectionEnd;

            activeEl.value =
                activeEl.value.substring(0, start) +
                text +
                activeEl.value.substring(end);

            // 移动光标到插入内容后面
            activeEl.selectionStart = activeEl.selectionEnd = start + text.length;
        }
        else if (activeEl.isContentEditable) {
            // contenteditable 元素（如 div[contenteditable]）
            const sel = window.getSelection();
            if (sel.rangeCount) {
                const range = sel.getRangeAt(0);
                range.deleteContents();
                range.insertNode(document.createTextNode(text));

                // 移动光标
                range.collapse(false);
                sel.removeAllRanges();
                sel.addRange(range);
            }
        }

        // 可选：让输入框重新获得焦点（有时会丢失）
        activeEl.focus();

        activeEl.dispatchEvent(new Event('input',  { bubbles: true, cancelable: true }));
        activeEl.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
    }
});