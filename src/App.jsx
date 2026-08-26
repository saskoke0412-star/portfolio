import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import HTMLFlipBook from 'react-pageflip'

const MIN_ZOOM = 1
const MAX_ZOOM = 2.5
const ZOOM_STEP = 0.25

const getBookSize = () => {
  const mobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 700
  const landscapePhone = mobile && window.innerWidth > window.innerHeight
  const viewportHeight = window.visualViewport && window.visualViewport.scale <= 1.01
    ? window.visualViewport.height
    : window.innerHeight
  const sidebarWidth = Math.min(280, Math.max(180, window.innerWidth * 0.24))
  const reservedHeight = landscapePhone ? 12 : 190
  const availableHeight = Math.min(landscapePhone ? 1200 : 877, Math.max(220, viewportHeight - reservedHeight))
  const widthFromHeight = Math.round(availableHeight / 1.4142)
  const availableWidth = landscapePhone
    ? (window.innerWidth - sidebarWidth - 28) / 2
    : mobile
      ? (window.innerWidth - 24) / 2
    : (window.innerWidth - 80) / 2
  const width = Math.round(Math.min(landscapePhone ? 900 : 620, widthFromHeight, availableWidth))
  return { width, height: Math.round(width * 1.4142), mobile, landscapePhone }
}

const Icon = ({ name, size = 18 }) => {
  const paths = {
    previous: <path d="m15 18-6-6 6-6" />,
    next: <path d="m9 18 6-6-6-6" />,
    expand: <><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></>,
    shrink: <><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M16 3v3a2 2 0 0 0 2 2h3" /><path d="M8 21v-3a2 2 0 0 0-2-2H3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></>,
    rotate: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /><rect x="7" y="8" width="8" height="12" rx="1" /></>,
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
  const [showRotateHelp, setShowRotateHelp] = useState(false)
  const [zoom, setZoom] = useState(MIN_ZOOM)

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
    const stage = stageRef.current
    if (!stage) return undefined

    let pinching = false

    const keepPinchForBrowser = (event) => {
      if (event.touches?.length > 1) pinching = true
      if (!pinching) return

      event.stopPropagation()
      if (event.type === 'touchend' && event.touches.length === 0) pinching = false
    }

    stage.addEventListener('touchstart', keepPinchForBrowser, { capture: true, passive: true })
    stage.addEventListener('touchmove', keepPinchForBrowser, { capture: true, passive: true })
    stage.addEventListener('touchend', keepPinchForBrowser, { capture: true, passive: true })
    stage.addEventListener('touchcancel', keepPinchForBrowser, { capture: true, passive: true })
    return () => {
      stage.removeEventListener('touchstart', keepPinchForBrowser, true)
      stage.removeEventListener('touchmove', keepPinchForBrowser, true)
      stage.removeEventListener('touchend', keepPinchForBrowser, true)
      stage.removeEventListener('touchcancel', keepPinchForBrowser, true)
    }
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

  const requestLandscape = useCallback(async () => {
    try {
      if (!document.fullscreenElement) await stageRef.current?.requestFullscreen()
      if (!screen.orientation?.lock) throw new Error('orientation-lock-unsupported')
      await screen.orientation.lock('landscape')
    } catch {
      setShowRotateHelp(true)
    }
  }, [])

  const onFlip = useCallback((event) => setCurrentPage(event.data), [])
  const changeZoom = useCallback((amount) => {
    setZoom((current) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current + amount)))
  }, [])
  const displayFrom = currentPage + 1
  const displayTo = Math.min(currentPage + (currentPage === 0 ? 1 : 2), pages.length)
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
        <div className={`book-stage${zoom > MIN_ZOOM ? ' book-stage--zoomed' : ''}`}>
          {pages.length > 0 ? (
            <HTMLFlipBook
              key={`${bookSize.width}-${bookSize.height}-${bookSize.mobile}-${bookSize.landscapePhone}`}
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
              usePortrait={false}
              flippingTime={850}
              drawShadow
              autoSize
              showPageCorners={false}
              disableFlipByClick={false}
              className="flip-book"
              style={zoom > MIN_ZOOM ? { zoom } : undefined}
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
        <button className="nav-button nav-button--previous" type="button" onClick={() => bookRef.current?.pageFlip()?.flipPrev()} disabled={currentPage === 0} aria-label="上一页">
          <Icon name="previous" />
        </button>
        <div className="pagination" aria-live="polite">
          <span className="pagination__current">{pages.length ? String(displayFrom).padStart(2, '0') : '00'}{displayTo > displayFrom ? `–${String(displayTo).padStart(2, '0')}` : ''}</span>
          <span className="pagination__divider" />
          <span className="pagination__total">{String(pages.length).padStart(2, '0')}</span>
        </div>
        <button className="nav-button nav-button--next" type="button" onClick={() => bookRef.current?.pageFlip()?.flipNext()} disabled={!pages.length || currentPage >= pages.length - 1} aria-label="下一页">
          <Icon name="next" />
        </button>
        <div className="zoom-controls" aria-label="作品集缩放控件">
          <button type="button" onClick={() => changeZoom(-ZOOM_STEP)} disabled={zoom <= MIN_ZOOM} aria-label="缩小作品集">−</button>
          <button className="zoom-controls__value" type="button" onClick={() => setZoom(MIN_ZOOM)} aria-label="恢复作品集原始大小" title="恢复 100%">{Math.round(zoom * 100)}%</button>
          <button type="button" onClick={() => changeZoom(ZOOM_STEP)} disabled={zoom >= MAX_ZOOM} aria-label="放大作品集">＋</button>
        </div>
      </footer>

      {bookSize.mobile && window.innerHeight > window.innerWidth && (
        <button className="rotate-button" type="button" onClick={requestLandscape}>
          <Icon name="rotate" size={16} />
          <span>建议横屏</span>
        </button>
      )}

      {showRotateHelp && (
        <div className="rotate-help" role="dialog" aria-modal="true" aria-label="横屏观看提示">
          <div className="rotate-help__card">
            <Icon name="rotate" size={26} />
            <p>请关闭手机的竖屏锁定，然后将设备旋转至横屏观看双页作品集。</p>
            <button type="button" onClick={() => setShowRotateHelp(false)}>知道了</button>
          </div>
        </div>
      )}

      <div className="progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
      <p className="hint">拖动页角翻阅 <span>·</span> 触摸滑动 <span>·</span> ← → 键切换</p>
    </main>
  )
}

export default App
