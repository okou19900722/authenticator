import { Base64 } from './base64.js'

async function hmac(alg,keyBytes,data){const algo=alg==='SHA1'?'SHA-1':alg==='SHA256'?'SHA-256':'SHA-512';const key=await crypto.subtle.importKey('raw',keyBytes,{name:'HMAC',hash:{name:algo}},false,['sign']);const sig=await crypto.subtle.sign('HMAC',key,data);return new Uint8Array(sig)}
function truncate(hmacRes,digits){const offset=hmacRes[hmacRes.length-1]&0x0f;const p=(hmacRes[offset]&0x7f)<<24|(hmacRes[offset+1]&0xff)<<16|(hmacRes[offset+2]&0xff)<<8|(hmacRes[offset+3]&0xff);const mod=digits===8?100000000:1000000;return p%mod}
function counterToBytes(counter){const b=new ArrayBuffer(8);const v=new DataView(b);const hi=Math.floor(counter/Math.pow(2,32));const lo=counter>>>0;v.setUint32(0,hi);v.setUint32(4,lo);return new Uint8Array(b)}
async function hotp(secret,counter,alg,digits){const data=counterToBytes(counter);const mac=await hmac(alg,secret,data);return truncate(mac,digits)}

async function importPublicKey(pem){const clean=pem.replace(/-----BEGIN PUBLIC KEY-----/,'').replace(/-----END PUBLIC KEY-----/,'').replace(/\r?\n/g,'');const der=Base64.decode(clean);return crypto.subtle.importKey('spki',der,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt'])}
async function importPrivateKey(pem){const clean=pem.replace(/-----BEGIN PRIVATE KEY-----/,'').replace(/-----END PRIVATE KEY-----/,'').replace(/\r?\n/g,'');const der=Base64.decode(clean);return crypto.subtle.importKey('pkcs8',der,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt'])}
async function encrypt(plainBytes,publicPem){const pub=await importPublicKey(publicPem);const aesKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);const iv=crypto.getRandomValues(new Uint8Array(12));const ctBuf=await crypto.subtle.encrypt({name:'AES-GCM',iv},aesKey,plainBytes);const rawKey=await crypto.subtle.exportKey('raw',aesKey);const wrapped=await crypto.subtle.encrypt({name:'RSA-OAEP'},pub,rawKey);return {wrappedKey:new Uint8Array(wrapped),iv,ct:new Uint8Array(ctBuf)}}
function serialize(enc){const parts=[];parts.push(new Uint8Array([1]));const lk=varint(enc.wrappedKey.length);parts.push(lk);parts.push(enc.wrappedKey);const liv=varint(enc.iv.length);parts.push(liv);parts.push(enc.iv);const lct=varint(enc.ct.length);parts.push(lct);parts.push(enc.ct);return concat(parts)}
function deserialize(u8){let i=0;const ver=u8[i];i++;const lk=readVarint(u8,i);i=lk.offset;const wrapped=u8.slice(i,i+lk.value);i+=lk.value;const liv=readVarint(u8,i);i=liv.offset;const iv=u8.slice(i,i+liv.value);i+=liv.value;const lct=readVarint(u8,i);i=lct.offset;const ct=u8.slice(i,i+lct.value);return {wrappedKey:wrapped,iv,ct}}
async function decrypt(enc,privatePem){const priv=await importPrivateKey(privatePem);const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},priv,enc.wrappedKey);const aesKey=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:enc.iv},aesKey,enc.ct);return new Uint8Array(pt)}
function varint(n){const out=[];let v=n>>>0;while(v>=0x80){out.push((v&0x7f)|0x80);v>>=7}out.push(v);return new Uint8Array(out)}
function readVarint(u8,offset){let res=0;let shift=0;let i=offset;while(true){const b=u8[i];i++;res|=(b&0x7f)<<shift;if((b&0x80)===0)break;shift+=7}return {value:res,offset:i}}
function concat(arrs){let len=0;for(const a of arrs)len+=a.length;const u8=new Uint8Array(len);let o=0;for(const a of arrs){u8.set(a,o);o+=a.length}return u8}
export const OTP={hotp}
export const HybridCrypto={encrypt,deserialize,serialize,decrypt}
