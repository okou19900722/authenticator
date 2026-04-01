import {OTP} from "./crypto.js";
import {Base64} from "./base64.js";

function formatCode(num, digits) {
    return String(num).padStart(digits, '0')
}

export function nowSeconds() {
    return Math.floor(Date.now() / 1000)
}
export async function computeCode(item) {
    if (item.type === 'TOTP') {
        const step = item.step || 30
        const t = nowSeconds()
        const counter = Math.floor(t / step)
        const secret = item.base32 ? toBytes(item.secret) : Base64.decode(item.secret);
        const alg = item.algorithm || 'SHA1'
        const digits = item.digits || 6
        const code = await OTP.hotp(secret, counter, alg, digits)
        return formatCode(code, digits)
    }
    if (item.type === 'HOTP') {
        const secret = item.base32 ? toBytes(item.secret) : Base64.decode(item.secret);
        const alg = item.algorithm || 'SHA1'
        const digits = item.digits || 6
        const code = await OTP.hotp(secret, item.counter || 0, alg, digits)
        return formatCode(code, digits)
    }
    return ''
}

function toBytes(secretStr){
    // 支持 Base32 或 Hex（简单判断）
    const s = secretStr.trim().toUpperCase();
    // Base32 解码
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = '';
    for(const ch of s.replace(/=+$/,'')){
        const val = alphabet.indexOf(ch);
        if(val < 0) continue;
        bits += val.toString(2).padStart(5,'0');
    }
    const bytes = new Uint8Array(Math.floor(bits.length/8));
    for(let i=0;i<bytes.length;i++) bytes[i] = parseInt(bits.slice(i*8,i*8+8),2);
    return bytes;
}