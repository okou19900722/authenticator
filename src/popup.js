import { Storage } from './lib/storage.js'
import { Base64 } from './lib/base64.js'
import { Proto } from './lib/protobuf.js'
import { Git } from './lib/git.js'
import { HybridCrypto } from './lib/crypto.js'
import {computeCode, nowSeconds} from "./lib/totp.js";

const container = document.getElementById('container')
const progressBar = document.getElementById('progressBar')
const cardList = document.getElementById('cardList')
const uploadBtn = document.getElementById('uploadBtn')
const settingsBtn = document.getElementById('settingsBtn')
const themeSwitch = document.getElementById('themeSwitch')

let items = []
let config = null


function tickProgress() {
  const step = 30
  const r = nowSeconds() % step
  const p = (r / step) * 100
  progressBar.style.width = p + '%'
}

function renderAddCardButton() {
  const div = document.createElement('div')
  div.className = 'card add-card'
  const btn = document.createElement('button')
  btn.className = 'icon-btn'
  btn.textContent = '+'
  btn.onclick = () => {
    renderAddInline()
  }
  div.appendChild(btn)
  cardList.appendChild(div)
}

async function renderCard(item, idx) {
  const div = document.createElement('div')
  div.className = 'card'

  const left = document.createElement('div')
  left.className = 'code'
  left.textContent = '------'

  const right = document.createElement('div')
  right.className = 'code-right'
  const meta = document.createElement('div')
  meta.className = 'meta'
  const parts = []
  if (item.issuer) parts.push(item.issuer)
  if (item.name) parts.push(item.name)
  meta.innerHTML = parts.join(' | ') + " |&nbsp;"

  const preview = document.createElement('div')
  preview.className = 'preview'
  preview.textContent = "预览"
  let qrcodePreview = document.getElementById("qrcode-preview");
  let qrcodeNode = document.getElementById("qrcode");
  qrcodePreview.style.display = "none";
  preview.onmouseenter = () => {
    qrcodePreview.style.display = "flex";
    qrcodeNode.innerHTML = '';
    let text = `otpauth://${item.type.toLowerCase()}/xxx:${encodeURI(item.name)}?issuer=${encodeURI(item.issuer)}&secret=${item.secret.trim()}&algorithm=${item.algorithm}&digits=${item.digits}&period=30`;
    console.log(text)
    new QRCode(qrcodeNode, {
      text: text,
      width: 128,
      height: 128,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.L
    });
  }
  preview.onmouseleave = () => {
    qrcodePreview.style.display = "none";
    qrcodeNode.innerHTML = '';
  }

  right.appendChild(meta)
  right.appendChild(preview)

  const del = document.createElement('button')
  del.className = 'icon-btn delete'
  del.innerHTML = `<svg class="icon" style="width: 1em;height: 1em;vertical-align: middle;fill: currentColor;overflow: hidden;" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" ><path d="M646.022677 512.096136l350.142243-350.142244c36.857078-36.857078 36.857078-96.74983 0-134.118812s-96.74983-36.857078-134.118812 0L511.903864 377.977323 161.761621 27.83508c-36.857078-36.857078-96.74983-36.857078-134.118812 0-36.857078 36.857078-36.857078 96.74983 0 134.118812L377.785052 512.096136 27.642809 862.238379c-36.857078 36.857078-36.857078 96.74983 0 134.118812 36.857078 36.857078 96.74983 36.857078 134.118812 0l350.142243-350.142243 350.142244 350.142243c36.857078 36.857078 96.74983 36.857078 134.118812 0 36.857078-36.857078 36.857078-96.74983 0-134.118812L646.022677 512.096136z" ></path></svg>`
  del.onclick = async () => {
    items.splice(idx, 1)
    await Storage.setItems(items)
    refresh()
  }

  div.ondblclick = () => {
    renderEditInline(item, idx, div)
  }

  div.appendChild(left)
  div.appendChild(right)
  div.appendChild(del)
  cardList.appendChild(div)

  await updateCodeLoop(item, left)

  left.onclick = async () => {
      console.log(left.textContent);
      await navigator.clipboard.writeText(left.textContent);
  }
}

function renderEditInline(item, idx, container) {
  container.innerHTML = ''
    renderEditorInline(container, item, info => {
          items[idx] = info
    })
}

function renderEditorInline(container, item, saveAction) {
    item = item || {}
    container.className = 'card edit'

    const left = document.createElement("div");
    left.className = 'left'
    const top = document.createElement("div");
    top.className = 'top'
    const bottom = document.createElement("div");
    bottom.className = 'bottom'
    left.appendChild(top)
    left.appendChild(bottom)

    const name = document.createElement('input')
    name.className = 'input'
    name.value = item.name || ''
    name.placeholder = '账号'

    const issuer = document.createElement('input')
    issuer.className = 'input'
    issuer.value = item.issuer || ''
    issuer.placeholder = '发码平台'

    const secret = document.createElement('input')
    secret.className = 'input'
    secret.value = item.secret || ''
    secret.placeholder = '密钥Base64'

    top.appendChild(name)
    top.appendChild(issuer)
    top.appendChild(secret)

    const typeSel = document.createElement('select')
    ;['TOTP', 'HOTP'].forEach((v) => {
        const o = document.createElement('option')
        o.value = v
        o.textContent = v
        typeSel.appendChild(o)
    })
    typeSel.value = item.type || 'TOTP'

    const algSel = document.createElement('select')
    ;['SHA1', 'SHA256', 'SHA512'].forEach((v) => {
        const o = document.createElement('option')
        o.value = v
        o.textContent = v
        algSel.appendChild(o)
    })
    algSel.value = item.algorithm || 'SHA1'

    const digitsSel = document.createElement('select')
    ;[6, 8].forEach((v) => {
        const o = document.createElement('option')
        o.value = String(v)
        o.textContent = String(v)
        digitsSel.appendChild(o)
    })
    digitsSel.value = String(item.digits || 6)

    bottom.appendChild(typeSel)
    bottom.appendChild(algSel)
    bottom.appendChild(digitsSel)

    const save = document.createElement('button')
    save.className = 'save-btn'
    save.textContent = '保存'
    save.onclick = async () => {
        saveAction({
            name: name.value || '',
            issuer: issuer.value || '',
            secret: secret.value || '',
            base32: true,
            type: typeSel.value,
            algorithm: algSel.value,
            digits: Number(digitsSel.value),
            counter: item.counter || 0,
        });
        await Storage.setItems(items)
        refresh()
    }

    const cancel = document.createElement('button')
    cancel.className = 'cancel-btn'
    cancel.textContent = '取消'
    cancel.onclick = async () => {
        refresh()
    }

    const right = document.createElement("div");
    right.className = 'right'

    right.appendChild(save)
    right.appendChild(cancel)

    container.appendChild(left)
    container.appendChild(right)
}
function renderAddInline() {
    const container = document.createElement('div')
    renderEditorInline(container, null, info => {
        items.unshift(info)
    })
    cardList.prepend(container)
}

function refresh() {
  cardList.innerHTML = ''
  renderAddCardButton()
  items.forEach((it, i) => renderCard(it, i))
}

async function updateCodeLoop(item, leftEl) {
  async function update() {
    leftEl.textContent = await computeCode(item)
  }
  await update()
  setInterval(update, 1000)
}

async function upload() {
  if (!config || !config.platform) return

  const payload = {
    otp_parameters: items.map((it) => ({
      secret: Base64.decode(it.secret),
      name: it.name || '',
      issuer: it.issuer || '',
      algorithm: mapAlgorithm(it.algorithm),
      digits: mapDigits(it.digits),
      type: mapType(it.type),
      counter: it.counter || 0,
    })),
    version: 1,
    batch_size: items.length,
    batch_index: 0,
    batch_id: Date.now() % 2147483647,
  }

  const bytes = Proto.encodeGoogleAuthenticatorImport(payload)
  const enc = await HybridCrypto.encrypt(bytes, config.publicKeyPem)
  const encrypted = HybridCrypto.serialize(enc)

  const filePath = config.filePath || 'authenticator.dat'
  const client = Git.forPlatform(config)
  const prev = await client.getFile(filePath)

  const put = {
    path: filePath,
    sha: prev && prev.sha ? prev.sha : undefined,
    content: encrypted,
  }
  await client.putFile(put)
}

function mapAlgorithm(a) {
  if (a === 'SHA1') return 1
  if (a === 'SHA256') return 2
  if (a === 'SHA512') return 3
  return 1
}

function mapDigits(d) {
  if (d === 6) return 1
  if (d === 8) return 2
  return 1
}

function mapType(t) {
  if (t === 'HOTP') return 1
  if (t === 'TOTP') return 2
  return 2
}

async function tryFetchRemote() {
  if (!config || !config.platform) return

  const filePath = config.filePath || 'authenticator.dat'
  const client = Git.forPlatform(config)
  try {
    const f = await client.getFile(filePath)
    const enc = HybridCrypto.deserialize(f.content)
    const dec = await HybridCrypto.decrypt(enc, config.privateKeyPem)
    const obj = Proto.decodeGoogleAuthenticatorImport(dec)
    const newItems = (obj.otp_parameters || []).map((p) => ({
      secret: Base64.encode(p.secret),
      name: p.name || '',
      issuer: p.issuer || '',
      algorithm: revAlgorithm(p.algorithm),
      digits: revDigits(p.digits),
      type: revType(p.type),
      counter: Number(p.counter || 0),
    }))
    if (newItems && Array.isArray(newItems)) {
      items = newItems
      await Storage.setItems(items)
      refresh()
    }
  } catch (e) {}
}

function revAlgorithm(v) {
  if (v === 1) return 'SHA1'
  if (v === 2) return 'SHA256'
  if (v === 3) return 'SHA512'
  return 'SHA1'
}

function revDigits(v) {
  if (v === 1) return 6
  if (v === 2) return 8
  return 6
}

function revType(v) {
  if (v === 1) return 'HOTP'
  if (v === 2) return 'TOTP'
  return 'TOTP'
}

function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme)
}

async function setTheme(next) {
  applyTheme(next)
  const current = await Storage.getConfig()
  current.theme = next
  await Storage.setConfig(current)
  config = current
  if (themeSwitch) themeSwitch.checked = next === 'dark'
}

settingsBtn.onclick = () => {
  chrome.runtime.openOptionsPage()
}

uploadBtn.onclick = () => {
  upload()
}

if (themeSwitch) {
  themeSwitch.onchange = () => {
    setTheme(themeSwitch.checked ? 'dark' : 'light')
  }
}


async function init() {
  config = await Storage.getConfig()
  items = await Storage.getItems()

  const initialTheme = config.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  applyTheme(initialTheme)
  if (!config.theme) {
    config.theme = initialTheme
    await Storage.setConfig(config)
  }
  if (themeSwitch) themeSwitch.checked = initialTheme === 'dark'

  if (container && config.popupWidth && config.popupHeight) {
    container.style.width = config.popupWidth + 'px'
    container.style.height = config.popupHeight + 'px'
  }

  if (container) {
    const ro = new ResizeObserver(async () => {
      const c = await Storage.getConfig()
      c.popupWidth = container.offsetWidth
      c.popupHeight = container.offsetHeight
      await Storage.setConfig(c)
      config = c
    })
    ro.observe(container)
  }

  refresh()
  tryFetchRemote()
  setInterval(tickProgress, 200)
}

init()
