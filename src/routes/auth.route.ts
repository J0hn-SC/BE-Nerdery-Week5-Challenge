import express, { Router } from 'express'
import asyncHandler from 'express-async-handler'
import { forgotPassword, refreshToken, resetPassword, signin, signout, signup } from '../controllers/auth.controller'
import { authMiddleware } from '../middlewares/auth.middleware'


export function authRoutes(): Router {
  const router = express.Router()
  router.post('/signup', asyncHandler(signup))
  router.post('/signin', asyncHandler(signin))
  router.post('/refresh', asyncHandler(refreshToken))
  router.post('/signout', authMiddleware, asyncHandler(signout))
  router.post('/forgot-password', asyncHandler(forgotPassword))
  router.post('/reset-password', asyncHandler(resetPassword))
  return router
}