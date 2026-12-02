import { h } from 'hastscript'
import { visit } from 'unist-util-visit'

// 站内根相对图片地址（以 / 开头）：统一拼上部署 base 前缀，与 rehypeLink 口径一致，
// 内容作者继续写 /xxx.webp 的根相对地址即可，不需要感知子路径。
export function rehypeImage(options = {}) {
  const base = (options.base || '').replace(/\/$/, '')
  return function (tree) {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName === 'p' && node.children.length === 1) {
        const child = node.children[0]
        if (child.tagName === 'img') {
          parent.children[index] = buildFigure(child, base)
        }
      } else if (node.tagName === 'img') {
        parent.children[index] = buildImage(node, base)
      }
    })
  }
}

function withBase(src, base) {
  if (
    base &&
    typeof src === 'string' &&
    src.startsWith('/') &&
    src !== base &&
    !src.startsWith(`${base}/`)
  ) {
    return `${base}${src}`
  }
  return src
}

function buildImage(node, base) {
  const imgProps = { ...node.properties, src: withBase(node.properties.src, base) }

  return h('img', { ...imgProps, loading: 'lazy' })
}

function buildFigure(node, base) {
  let imgTitle = node.properties.title
  if (imgTitle) {
    imgTitle = imgTitle.trim()
  }

  return h('figure', null, [buildImage(node, base), imgTitle ? h('figcaption', imgTitle) : null])
}
