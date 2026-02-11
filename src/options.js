import { Storage } from './lib/storage.js'

const platform=document.getElementById('platform')
const token=document.getElementById('token')
const owner=document.getElementById('owner')
const repo=document.getElementById('repo')
const filePath=document.getElementById('filePath')
const publicKeyPem=document.getElementById('publicKeyPem')
const privateKeyPem=document.getElementById('privateKeyPem')
const saveBtn=document.getElementById('saveBtn')
const optThemeSwitch=document.getElementById('optThemeSwitch')

function applyTheme(theme){document.body.setAttribute('data-theme',theme)}

async function load(){const c=await Storage.getConfig();const initialTheme=c.theme||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');applyTheme(initialTheme);if(optThemeSwitch)optThemeSwitch.checked=initialTheme==='dark';if(c&&c.platform)platform.value=c.platform;if(c&&c.token)token.value=c.token;if(c&&c.owner)owner.value=c.owner;if(c&&c.repo)repo.value=c.repo;if(c&&c.filePath)filePath.value=c.filePath;if(c&&c.publicKeyPem)publicKeyPem.value=c.publicKeyPem||'';if(c&&c.privateKeyPem)privateKeyPem.value=c.privateKeyPem||''}

saveBtn.onclick=async()=>{const c={platform:platform.value,token:token.value,owner:owner.value,repo:repo.value,filePath:filePath.value,publicKeyPem:publicKeyPem.value,privateKeyPem:privateKeyPem.value};await Storage.setConfig(c)}

if(optThemeSwitch){optThemeSwitch.onchange=async()=>{const next=optThemeSwitch.checked?'dark':'light';applyTheme(next);const c=await Storage.getConfig();c.theme=next;await Storage.setConfig(c)}}

load()
