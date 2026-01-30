import express, { Router } from 'express'
import asyncHandler from 'express-async-handler'
import { forgotPasswordHandler, resetPasswordHandler, signin, signout, signup } from '../controllers/auth.controller'
import { authMiddleware } from '../middlewares/auth.middleware'

// const router = express.Router()

// export function authRoutes(): Router {
//   router.route('/signup').post(asyncHandler(signup))
//   return router
// }

export function authRoutes(): Router {
  const router = express.Router()
  // router.route('/signup').post(asyncHandler(signup))
  router.post('/signup', asyncHandler(signup))
  router.post('/signin', asyncHandler(signin))
  router.post('/signout', authMiddleware, asyncHandler(signout))
  router.post('/forgot-password', asyncHandler(forgotPasswordHandler))
  router.post('/reset-password', asyncHandler(resetPasswordHandler))
  return router
}