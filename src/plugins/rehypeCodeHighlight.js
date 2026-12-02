import rehypeShiki from '@shikijs/rehype'
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
  transformerNotationErrorLevel,
  transformerMetaHighlight,
} from '@shikijs/transformers'

// 行首 +/- 的 diff 高亮（transformerNotationDiff 只支持注释标记，这里补充行首符号）
function transformerLineDiff() {
  return {
    name: 'folio:line-diff',
    code(node) {
      if (node.tagName !== 'code') return node
      node.children.forEach(line => {
        if (line.tagName !== 'span') return
        let text = ''
        const collect = n => {
          if (n.type === 'text') text += n.value
          if (n.children) n.children.forEach(collect)
        }
        collect(line)
        if (text.startsWith('+')) {
          this.addClassToHast(line, 'diff')
          this.addClassToHast(line, 'add')
        } else if (text.startsWith('-')) {
          this.addClassToHast(line, 'diff')
          this.addClassToHast(line, 'remove')
        }
      })
      return node
    },
  }
}

export const rehypeCodeHighlight = [
  rehypeShiki,
  {
    themes: {
      // 浅色用高对比变体：原 github-light 的字符串绿 #22863A 在代码底色上只有 4.2:1，
      // 过不了 WCAG AA（Lighthouse 无障碍扣分）；HC 版同色系、对比达标。
      light: 'github-light-high-contrast',
      dark: 'github-dark',
    },
    defaultColor: false,
    // diff / 高亮 / 词高亮 / error-warning 标注
    transformers: [
      transformerNotationDiff(),
      transformerNotationHighlight(),
      transformerNotationWordHighlight(),
      transformerNotationErrorLevel(),
      transformerMetaHighlight(),
      transformerLineDiff(),
    ],
  },
]
