import { h } from 'hastscript'
import { visit } from 'unist-util-visit'

const TERMINAL_LANGS = ['bash', 'sh', 'shell', 'zsh', 'console', 'terminal', 'powershell']

export function rehypeCodeBlock() {
  return function (tree) {
    visit(tree, { tagName: 'pre' }, (node, index, parent) => {
      const child = node.children[0]
      if (!child || child.type !== 'element' || child.tagName !== 'code' || !child.properties) {
        return
      }
      const classes = child.properties.className
      let lang = ''
      if (!classes) {
        child.properties = { className: ['language-text'] }
        lang = 'text'
      } else {
        lang = classes[0].slice(9)
      }

      // 解析 fence meta：title="文件名" / showLineNumbers / wrap 等
      const meta = child.data?.meta || ''
      const titleMatch = meta.match(/title=["']([^"']*)["']/)
      const title = titleMatch ? titleMatch[1] : null
      const showLineNumbers = /\bshowLineNumbers\b/.test(meta)

      const isTerminal = TERMINAL_LANGS.includes(lang)
      const showTitleBar = !!title || isTerminal

      const children = []
      if (showTitleBar) {
        // 有标题或终端语言时显示 macOS 风格标题栏（三个圆点 + 名称），替代语言标签
        const label = title || lang
        children.push(
          h('div', { class: 'code-title' }, [
            h('span', { class: 'code-title-dots' }, [h('i'), h('i'), h('i')]),
            h('span', { class: 'code-title-text' }, label),
          ]),
        )
      } else {
        children.push(h('span', { class: 'lang-tag' }, lang))
      }

      children.push(node)

      const className = ['code-block']
      if (isTerminal) className.push('terminal')
      if (showLineNumbers) className.push('line-numbers')

      const codeBlock = h('div', { class: className.join(' ') }, children)
      parent.children[index] = codeBlock
    })
  }
}
