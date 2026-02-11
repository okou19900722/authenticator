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
        const secret = Base64.decode(item.secret)
        const alg = item.algorithm || 'SHA1'
        const digits = item.digits || 6
        const code = await OTP.hotp(secret, counter, alg, digits)
        return formatCode(code, digits)
    }
    if (item.type === 'HOTP') {
        const secret = Base64.decode(item.secret)
        const alg = item.algorithm || 'SHA1'
        const digits = item.digits || 6
        const code = await OTP.hotp(secret, item.counter || 0, alg, digits)
        return formatCode(code, digits)
    }
    return ''
}