export const Storage = {
  getItems: async () => {
    return new Promise((resolve) => {
      chrome.storage.local.get(['items'], (v) => {
        resolve(v.items || [])
      })
    })
  },
  setItems: async (items) => {
    return new Promise((resolve) => {
      chrome.storage.local.set({ items }, () => resolve())
    })
  },
  getConfig: async () => {
    return new Promise((resolve) => {
      chrome.storage.local.get(['config'], (v) => {
        resolve(v.config || {})
      })
    })
  },
  setConfig: async (config) => {
    return new Promise((resolve) => {
      chrome.storage.local.set({ config }, () => resolve())
    })
  },
}
