import { Base64 } from './base64.js'

function githubClient(config) {
  const base = 'https://api.github.com'

  async function getFile(path) {
    const u =
      base +
      '/repos/' +
      encodeURIComponent(config.owner) +
      '/' +
      encodeURIComponent(config.repo) +
      '/contents/' +
      encodeURIComponent(path)

    const res = await fetch(u, {
      headers: {
        Authorization: 'Bearer ' + config.token,
        Accept: 'application/vnd.github+json',
      },
    })
    if (res.status === 200) {
      const j = await res.json()
      const content = (j.content || '').replace(/\n/g, '')
      const u8 = Base64.decode(content)
      return { path, sha: j.sha, content: u8 }
    }
    return { path, sha: undefined, content: new Uint8Array(0) }
  }

  async function putFile(file) {
    const u =
      base +
      '/repos/' +
      encodeURIComponent(config.owner) +
      '/' +
      encodeURIComponent(config.repo) +
      '/contents/' +
      encodeURIComponent(file.path)

    const body = {
      message: 'Update Authenticator data',
      content: Base64.encode(file.content),
    }
    if (file.sha) body.sha = file.sha

    const res = await fetch(u, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer ' + config.token,
        Accept: 'application/vnd.github+json',
      },
      body: JSON.stringify(body),
    })
    if (res.status !== 200 && res.status !== 201) {
      throw new Error('upload failed')
    }
  }

  return { getFile, putFile }
}

export const Git = {
  forPlatform: (config) => {
    if (config.platform === 'github') return githubClient(config)
    throw new Error('unsupported platform')
  },
}
