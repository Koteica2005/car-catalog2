import { useEffect, useState } from 'react'
import './App.css'

type Car = {
  id: number
  brand: string
  country: string
  model: string
  year: number
  engine: string
  price: number
  description: string | null
  brandId: number
}

type Brand = {
  id: number
  name: string
  country: string
  carCount: number
}

type Stats = {
  totalCars: number
  totalBrands: number
  minPrice: number
  maxPrice: number
  minYear: number
  maxYear: number
}

const money = (value: number) =>
  new Intl.NumberFormat('uk-UA').format(value) + ' $'

const getCarPhoto = (car: Car) => {
  if (/yeti/i.test(car.model)) {
    return '/images/skoda-yeti.jpg'
  }
  if (/octavia/i.test(car.model)) {
    return '/images/skoda-octavia.jpg'
  }
  return null
}

function App() {
  const [cars, setCars] = useState<Car[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState('')
  const [brandId, setBrandId] = useState('')
  const [yearFrom, setYearFrom] = useState('')
  const [yearTo, setYearTo] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [engine, setEngine] = useState('')
  const [sort, setSort] = useState('newest')

  useEffect(() => {
    Promise.all([
      fetch('/api/cars/brands').then((response) => response.json()),
      fetch('/api/cars/stats').then((response) => response.json()),
    ])
      .then(([brandData, statsData]) => {
        setBrands(brandData)
        setStats(statsData)
      })
      .catch(() => setError('Не вдалося завантажити довідкові дані'))
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: String(page), limit: '9', sort })
      if (q) params.set('q', q)
      if (brandId) params.set('brandId', brandId)
      if (yearFrom) params.set('yearFrom', yearFrom)
      if (yearTo) params.set('yearTo', yearTo)
      if (minPrice) params.set('minPrice', minPrice)
      if (maxPrice) params.set('maxPrice', maxPrice)
      if (engine) params.set('engine', engine)

      fetch(`/api/cars?${params}`, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error('Помилка сервера')
          return response.json()
        })
        .then((result) => {
          setCars(result.data)
          setTotal(result.meta.total)
          setTotalPages(result.meta.totalPages)
        })
        .catch((caught: unknown) => {
          if (caught instanceof DOMException && caught.name === 'AbortError') return
          setError('Не вдалося завантажити автомобілі')
        })
        .finally(() => setLoading(false))
    }, 250)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [q, brandId, yearFrom, yearTo, minPrice, maxPrice, engine, sort, page])

  const resetFilters = () => {
    setQ('')
    setBrandId('')
    setYearFrom('')
    setYearTo('')
    setMinPrice('')
    setMaxPrice('')
    setEngine('')
    setSort('newest')
    setPage(1)
  }

  const changePage = (nextPage: number) => {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="На головну">
          <span className="brand-mark">CC</span>
          <span>Car Catalogue</span>
        </a>
        <span className="live-dot">Live inventory</span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">Аналітичний каталог</p>
          <h1>Знайди свою <em>наступну машину</em></h1>
        </div>
        {stats && (
          <div className="stats">
            <div><strong>{stats.totalCars}</strong><span>Авто</span></div>
            <div><strong>{stats.totalBrands}</strong><span>Марки</span></div>
            <div><strong>{stats.minYear}–{stats.maxYear}</strong><span>Роки</span></div>
          </div>
        )}
      </section>

      <section className="filters" aria-label="Фільтри каталога">
        <label className="search-field">
          <span>Пошук</span>
          <input value={q} onChange={(event) => { setQ(event.target.value); setPage(1) }} placeholder="Марка, модель, двигун..." />
        </label>
        <label>
          <span>Марка</span>
          <select value={brandId} onChange={(event) => { setBrandId(event.target.value); setPage(1) }}>
            <option value="">Усі марки</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>{brand.name} ({brand.carCount})</option>
            ))}
          </select>
        </label>
        <label><span>Рік від</span><input type="number" value={yearFrom} onChange={(event) => { setYearFrom(event.target.value); setPage(1) }} placeholder="2010" /></label>
        <label><span>Рік до</span><input type="number" value={yearTo} onChange={(event) => { setYearTo(event.target.value); setPage(1) }} placeholder="2026" /></label>
        <label><span>Ціна від</span><input type="number" value={minPrice} onChange={(event) => { setMinPrice(event.target.value); setPage(1) }} placeholder="$" /></label>
        <label><span>Ціна до</span><input type="number" value={maxPrice} onChange={(event) => { setMaxPrice(event.target.value); setPage(1) }} placeholder="$" /></label>
        <label><span>Двигун</span><input value={engine} onChange={(event) => { setEngine(event.target.value); setPage(1) }} placeholder="TSI, Hybrid..." /></label>
        <label>
          <span>Сортувати</span>
          <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}>
            <option value="newest">Спочатку нові</option>
            <option value="oldest">Спочатку старі</option>
            <option value="price_asc">Дешевші</option>
            <option value="price_desc">Дорожчі</option>
            <option value="name">За назвою</option>
          </select>
        </label>
        <button className="reset-button" type="button" onClick={resetFilters}>Скинути</button>
      </section>

      <section className="results">
        <div className="results-heading">
          <p><strong>{total}</strong> авто знайдено</p>
          {loading && <span className="loading">Оновлення...</span>}
        </div>
        {error && <div className="error-state">{error}</div>}
        {!loading && !error && cars.length === 0 && (
          <div className="empty-state">
            <span>0</span>
            <h2>Нічого не знайдено</h2>
            <p>Спробуйте змінити параметри фільтра.</p>
            <button type="button" onClick={resetFilters}>Очистити фільтри</button>
          </div>
        )}
        <div className="car-grid">
          {cars.map((car) => (
            <article className="car-card" key={car.id}>
              <div className="card-top">
                <span className="year">{car.year}</span>
                <span className="country">{car.country}</span>
              </div>
              <div className="card-visual">
                {getCarPhoto(car) ? (
                  <img
                    className="car-photo"
                    src={getCarPhoto(car)!}
                    alt={`${car.brand} ${car.model}`}
                  />
                ) : (
                  <span className="visual-brand">{car.brand.slice(0, 2).toUpperCase()}</span>
                )}
              </div>
              <div className="card-content">
                <p className="brand-name">{car.brand}</p>
                <h2>{car.model}</h2>
                <p className="engine">{car.engine}</p>
                <div className="card-footer">
                  <strong>{money(car.price)}</strong>
                  <span>#{String(car.id).padStart(3, '0')}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
        {totalPages > 1 && (
          <nav className="pagination" aria-label="Пагінація">
            <button type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>←</button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
              <button className={number === page ? 'active' : ''} type="button" key={number} onClick={() => changePage(number)}>{number}</button>
            ))}
            <button type="button" disabled={page === totalPages} onClick={() => changePage(page + 1)}>→</button>
          </nav>
        )}
      </section>
    </main>
  )
}

export default App
