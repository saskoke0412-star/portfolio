import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import HTMLFlipBook from 'react-pageflip'

const getBookSize = () => {
  const mobile = window.innerWidth <= 700
  const availableHeight = Math.min(877, Math.max(396, window.innerHeight - 190))
  const widthFromHeight = Math.round(availableHeight / 1.4142)
  const availableWidth = mobile
    ? window.innerWidth - 24
    : (window.innerWidth - 80) / 2
  const width = Math.round(Math.min(620, widthFromHeight, availableWidth))
  return { width, height: Math.round(width * 1.4142), mobile }
}

const Icon = ({ name, size = 18 }) => {
  const paths = {
    previous: <path d="m15 18-6-6 6-6" />,
    next: <path d="m9 18 6-6-6-6" />,
    expand: <><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></>,
    shrink: <><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M16 3v3a2 2 0 0 0 2 2h3" /><path d="M8 21v-3a2 2 0 0 0-2-2H3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

const PortfolioPage = forwardRef(({ page, number, eager }, ref) => (
  <div className="page" ref={ref}>
    <div className="page__paper">
      <img
        className="page__image"
        src={page.src}
        alt={`作品集第 ${number} 页`}
        draggable="false"
        loading={eager ? 'eager' : 'lazy'}
      />
      <span className="page__edge" aria-hidden="true" />
    </div>
  </div>
))
PortfolioPage.displayName = 'PortfolioPage'

function App() {
  const bookRef = useRef(null)
  const stageRef = useRef(null)
  const [pages, setPages] = useState([])
  const [currentPage, setCurrentPage] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [error, setError] = useState('')
  const [bookSize, setBookSize] = useState(getBookSize)

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}pages/pages.json`)
      .then((response) => {
        if (!response.ok) throw new Error('无法读取页面清单')
        return response.json()
      })
      .then((data) => setPages((data.pages ?? []).map((page) => ({
        ...page,
        src: `${import.meta.env.BASE_URL}${page.src.replace(/^\//, '')}`,
      }))))
      .catch(() => setError('未找到作品集图片，请先运行 npm run sync-pages。'))
  }, [])

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  useEffect(() => {
    const onResize = () => setBookSize(getBookSize())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') bookRef.current?.pageFlip()?.flipPrev()
      if (event.key === 'ArrowRight') bookRef.current?.pageFlip()?.flipNext()
      if (event.key.toLowerCase() === 'f') toggleFullscreen()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) await stageRef.current?.requestFullscreen()
      else await document.exitFullscreen()
    } catch {
      setError('当前浏览器未允许全屏显示。')
    }
  }, [])

  const onFlip = useCallback((event) => setCurrentPage(event.data), [])
  const displayFrom = currentPage + 1
  const displayTo = bookSize.mobile
    ? displayFrom
    : Math.min(currentPage + (currentPage === 0 ? 1 : 2), pages.length)
  const progress = pages.length > 1 ? (currentPage / (pages.length - 1)) * 100 : 0

  return (
    <main className="portfolio" ref={stageRef}>
      <header className="topbar">
        <div className="identity">
          <span className="identity__mark" aria-hidden="true" />
          <div>
            <p className="identity__title">ARCHITECTURE PORTFOLIO — WANG ZHENG</p>
            <p className="identity__subtitle">Selected Works · 2022–2026</p>
          </div>
        </div>
        <button className="icon-button fullscreen-button" type="button" onClick={toggleFullscreen} aria-label={isFullscreen ? '退出全屏' : '进入全屏'} title={isFullscreen ? '退出全屏' : '全屏浏览'}>
          <Icon name={isFullscreen ? 'shrink' : 'expand'} />
          <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
        </button>
      </header>

      <section className="viewer" aria-label="建筑作品集翻页阅读器">
        <div className="book-stage">
          {pages.length > 0 ? (
            <HTMLFlipBook
              key={`${bookSize.width}-${bookSize.height}-${bookSize.mobile}`}
              ref={bookRef}
              width={bookSize.width}
              height={bookSize.height}
              size="fixed"
              startPage={Math.min(currentPage, Math.max(0, pages.length - 1))}
              maxShadowOpacity={0.48}
              showCover
              mobileScrollSupport
              useMouseEvents
              swipeDistance={18}
              clickEventForward
              usePortrait={bookSize.mobile}
              flippingTime={850}
              drawShadow
              autoSize
              showPageCorners={false}
              disableFlipByClick={false}
              className="flip-book"
              onFlip={onFlip}
            >
              {pages.map((page, index) => (
                <PortfolioPage key={page.src} page={page} number={index + 1} eager={index < 4} />
              ))}
            </HTMLFlipBook>
          ) : (
            <div className="loading" role="status">
              <span className="loading__line" />
              <p>{error || '正在装帧作品集…'}</p>
            </div>
          )}
        </div>
      </section>

      <footer className="controls">
        <button className="nav-button" type="button" onClick={() => bookRef.current?.pageFlip()?.flipPrev()} disabled={currentPage === 0} aria-label="上一页">
          <Icon name="previous" />
        </button>
        <div className="pagination" aria-live="polite">
          <span className="pagination__current">{pages.length ? String(displayFrom).padStart(2, '0') : '00'}{displayTo > displayFrom ? `–${String(displayTo).padStart(2, '0')}` : ''}</span>
          <span className="pagination__divider" />
          <span className="pagination__total">{String(pages.length).padStart(2, '0')}</span>
        </div>
        <button className="nav-button" type="button" onClick={() => bookRef.current?.pageFlip()?.flipNext()} disabled={!pages.length || currentPage >= pages.length - 1} aria-label="下一页">
          <Icon name="next" />
        </button>
      </footer>

      <div className="progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
      <p className="hint">拖动页角翻阅 <span>·</span> 触摸滑动 <span>·</span> ← → 键切换</p>
    </main>
  )
}

export default App
