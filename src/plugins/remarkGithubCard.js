import { h as _h } from 'hastscript'

const DIRECTIVE_NAME = 'github'
const USER_AGENT = 'astro-folio'

function isDirective(node) {
  return (
    node.type === 'containerDirective' ||
    node.type === 'leafDirective' ||
    node.type === 'textDirective'
  )
}

// 从 Starlight 借用的辅助函数：生成一个带 hName/hProperties 的 mdast 节点
function h(el, attrs = {}, children = []) {
  const { properties, tagName } = _h(el, attrs)
  return {
    children: children.filter(child => !!child),
    data: { hName: tagName, hProperties: properties },
    type: 'paragraph',
  }
}

const fmt = n =>
  Intl.NumberFormat(undefined, {
    notation: 'compact',
    maximumFractionDigits: 1,
  })
    .format(n ?? 0)
    .replaceAll('\u202f', '')

export function remarkGithubCard() {
  return async tree => {
    tree.children = await Promise.all(
      tree.children.map(async node => {
        if (!isDirective(node)) return node
        if (node.type !== 'leafDirective' || node.name !== DIRECTIVE_NAME) return node

        let name = node.attributes?.repo ?? node.attributes?.user ?? null
        if (!name) return node

        name = name.endsWith('/') ? name.slice(0, -1) : name
        name = name.startsWith('https://github.com/')
          ? name.replace('https://github.com/', '')
          : name

        const parts = name.split('/')
        const realUrl = `https://github.com/${name}`

        try {
          if (parts.length > 1) {
            const res = await fetch(`https://api.github.com/repos/${name}`, {
              headers: { 'User-Agent': USER_AGENT },
            })
            if (!res.ok) throw new Error(`repo ${name} fetch failed`)
            const data = await res.json()
            const description = data.description
              ? data.description.replace(/:[a-zA-Z0-9_]+:/g, '')
              : undefined

            return h('div', { class: 'github-card' }, [
              h('div', { class: 'gh-title' }, [
                h('span', {
                  class: 'gh-avatar',
                  style: `background-image: url('${data.owner?.avatar_url}')`,
                }),
                h(
                  'a',
                  {
                    class: 'gh-text',
                    href: realUrl,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                  },
                  [{ type: 'text', value: `${parts[0]}/${parts[1]}` }],
                ),
                h('span', { class: 'gh-icon' }),
              ]),
              description &&
                h('div', { class: 'gh-description' }, [
                  { type: 'text', value: description },
                ]),
              h('div', { class: 'gh-chips' }, [
                h('span', { class: 'gh-stars' }, [
                  { type: 'text', value: fmt(data.stargazers_count) },
                ]),
                h('span', { class: 'gh-forks' }, [
                  { type: 'text', value: fmt(data.forks_count) },
                ]),
                data.license?.spdx_id &&
                  h('span', { class: 'gh-license' }, [
                    { type: 'text', value: data.license.spdx_id },
                  ]),
                data.language &&
                  h('span', { class: 'gh-language' }, [
                    { type: 'text', value: data.language },
                  ]),
              ]),
            ])
          } else if (parts.length === 1) {
            const res = await fetch(`https://api.github.com/users/${name}`, {
              headers: { 'User-Agent': USER_AGENT },
            })
            if (!res.ok) throw new Error(`user ${name} fetch failed`)
            const data = await res.json()

            return h('div', { class: 'github-card' }, [
              h('div', { class: 'gh-title' }, [
                h('span', {
                  class: 'gh-avatar',
                  style: `background-image: url('${data.avatar_url}')`,
                }),
                h(
                  'a',
                  {
                    class: 'gh-text',
                    href: realUrl,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                  },
                  [{ type: 'text', value: parts[0] }],
                ),
                h('span', { class: 'gh-icon' }),
              ]),
              h('div', { class: 'gh-chips' }, [
                h('span', { class: 'gh-followers' }, [
                  { type: 'text', value: fmt(data.followers) },
                ]),
                h('span', { class: 'gh-repositories' }, [
                  { type: 'text', value: fmt(data.public_repos) },
                ]),
                data.location &&
                  h('span', { class: 'gh-region' }, [
                    { type: 'text', value: data.location },
                  ]),
              ]),
            ])
          }
        } catch {
          // 请求失败时降级为普通链接，避免构建中断
          return h(
            'a',
            {
              class: 'github-link',
              href: realUrl,
              target: '_blank',
              rel: 'noopener noreferrer',
            },
            [{ type: 'text', value: realUrl }],
          )
        }

        return node
      }),
    )
  }
}
