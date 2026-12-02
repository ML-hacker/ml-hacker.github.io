import { visit } from 'unist-util-visit'

const TYPES = ['note', 'tip', 'important', 'warning', 'caution']

const DEFAULT_TITLE = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
}

function buildCallout(type, title, body) {
  return {
    type: 'callout',
    data: {
      hName: 'aside',
      hProperties: { className: ['callout'], dataCallout: type },
    },
    children: [
      {
        type: 'calloutTitle',
        data: { hName: 'p', hProperties: { className: ['callout-title'] } },
        children: title,
      },
      {
        type: 'calloutBody',
        data: { hName: 'div', hProperties: { className: ['callout-body'] } },
        children: body,
      },
    ],
  }
}

export function remarkCallout() {
  return tree => {
    // 1) 容器指令语法：:::note[标题] 内容 :::
    visit(tree, 'containerDirective', node => {
      const type = TYPES.includes(node.name) ? node.name : 'note'
      let title = [{ type: 'text', value: DEFAULT_TITLE[type] }]
      let body = node.children || []

      const first = body[0]
      if (first?.type === 'paragraph' && first.data?.directiveLabel) {
        title = first.children?.length ? first.children : title
        body = body.slice(1)
      }

      const callout = buildCallout(type, title, body)
      Object.assign(node, callout)
    })

    // 2) GitHub 风格：> [!NOTE] 或 > [!TIP] 自定义标题
    visit(tree, 'blockquote', node => {
      const children = node.children || []
      const first = children[0]
      if (first?.type !== 'paragraph') return
      const firstText = first.children?.[0]
      if (firstText?.type !== 'text') return

      const m = firstText.value.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+(.*))?$/i)
      if (!m) return

      const type = m[1].toLowerCase()
      const titleText = m[2]
      let title = [{ type: 'text', value: DEFAULT_TITLE[type] }]
      let body = children.slice(1)

      if (titleText) {
        title = [{ type: 'text', value: titleText }]
      }

      const callout = buildCallout(type, title, body)
      Object.assign(node, callout)
    })
  }
}
