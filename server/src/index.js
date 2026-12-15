import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import projectsRouter from './routes/projects.js'
import contactRouter from './routes/contact.js'
import adminRouter from './routes/admin.js'

const app = express()

// How many proxies sit in front of this server. Set TRUST_PROXY in production once measured.
const proxyHops = Number(process.env.TRUST_PROXY ?? 0)
if (proxyHops > 0) app.set('trust proxy', proxyHops)

app.use(helmet())
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

// TEMPORARY: shows how visitor addresses arrive. Remove after measuring.
app.get('/api/debug/ip', (req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({ ip: req.ip, forwardedFor: req.headers['x-forwarded-for'] ?? null, trustProxy: process.env.TRUST_PROXY ?? '0' })
})
app.use('/api/projects', projectsRouter)
app.use('/api/contact', contactRouter)
app.use('/api/admin', adminRouter)

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request body' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large' })
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

const port = Number(process.env.PORT) || 4000
app.listen(port, () => console.log(`API running on http://localhost:${port}`))


