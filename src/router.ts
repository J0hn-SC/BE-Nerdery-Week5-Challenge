import express, { Router } from 'express'
import { authRoutes } from './routes/auth.route'

const expressRouter = express.Router()

// export function router(app: Router): Router {
//   app.use('/api/v1/auth', authRoutes())

//   return expressRouter
// }

export function router(): Router {
  const router = Router()

  router.use('/api/v1/auth', authRoutes())

  return router
}