import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import projectsRouter from './routes/projects.js'

const app = express()

app.use(helmet())
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
app.use('/api/projects', projectsRouter)

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

const port = Number(process.env.PORT) || 4000
app.listen(port, () => console.log(`API running on http://localhost:${port}`))
