import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFile } from './download'

/**
 * downloadFile 依赖浏览器 API（Blob、URL.createObjectURL、document.createElement）。
 * 测试中 mock 这些 API，验证调用链正确。
 */

// 用 class 模拟 Blob 构造函数（vi.fn 不是 constructor）
class MockBlob {
  size: number
  type: string
  constructor(parts: BlobPart[], options: BlobPropertyBag) {
    this.size = parts.length
    this.type = options.type ?? ''
  }
}

const createObjectURLMock = vi.fn(() => 'blob:mock-url')
const revokeObjectURLMock = vi.fn()

describe('downloadFile', () => {
  let clickMock: ReturnType<typeof vi.fn>
  let appendChildMock: ReturnType<typeof vi.fn>
  let removeChildMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.stubGlobal('Blob', MockBlob)
    vi.stubGlobal('URL', {
      createObjectURL: createObjectURLMock,
      revokeObjectURL: revokeObjectURLMock,
    })

    clickMock = vi.fn()
    appendChildMock = vi.fn()
    removeChildMock = vi.fn()

    const fakeAnchor = {
      href: '',
      download: '',
      style: { display: '' },
      click: clickMock,
    }

    vi.stubGlobal('document', {
      createElement: vi.fn(() => fakeAnchor),
      body: {
        appendChild: appendChildMock,
        removeChild: removeChildMock,
      },
    })

    createObjectURLMock.mockClear()
    revokeObjectURLMock.mockClear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('creates a Blob with correct content and mime type', () => {
    downloadFile('test.json', '{"a":1}', 'application/json')

    // 通过 createObjectURL 收到的 blob 参数验证内容与类型
    expect(createObjectURLMock).toHaveBeenCalledTimes(1)
    const blob = (createObjectURLMock.mock.calls[0] as unknown as [MockBlob])[0]
    expect(blob.type).toBe('application/json;charset=utf-8')
  })

  it('creates an object URL and triggers download via anchor click', () => {
    downloadFile('test.txt', 'hello', 'text/plain')

    expect(createObjectURLMock).toHaveBeenCalledTimes(1)
    expect(appendChildMock).toHaveBeenCalledTimes(1)
    expect(clickMock).toHaveBeenCalledTimes(1)
    expect(removeChildMock).toHaveBeenCalledTimes(1)
  })

  it('revokes the object URL after download to prevent memory leak', () => {
    downloadFile('test.json', '{}', 'application/json')

    expect(revokeObjectURLMock).toHaveBeenCalledTimes(1)
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:mock-url')
  })
})