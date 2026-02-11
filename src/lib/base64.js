export const Base64 = {
  encode: (u8) => {
    let s = ''
    const chunk = 0x8000
    for (let i = 0; i < u8.length; i += chunk) {
      const sub = u8.subarray(i, i + chunk)
      s += String.fromCharCode.apply(null, sub)
    }
    return btoa(s)
  },
  decode: (s) => {
    try {
      let clean = (s || '')
      clean = clean.replace(/\r|\n|\s/g, '')
      clean = clean.replace(/-/g, '+').replace(/_/g, '/')
      const pad = clean.length % 4
      if (pad === 2) clean += '=='
      else if (pad === 3) clean += '='
      else if (pad === 1) return new Uint8Array(0)
      const bin = atob(clean)
      const u8 = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) {
        u8[i] = bin.charCodeAt(i)
      }
      return u8
    } catch {
      return new Uint8Array(0)
    }
  },
}
