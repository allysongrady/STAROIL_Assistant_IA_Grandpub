import type { RouteObject } from 'react-router-dom'
import { APP_ROUTES } from '../../constants'
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, VerifyOtpPage } from './pages'

// Public routes registered by the auth module.
export const authModuleRoutes: RouteObject[] = [
  { path: APP_ROUTES.login, element: <LoginPage /> },
  { path: APP_ROUTES.forgotPassword, element: <ForgotPasswordPage /> },
  { path: APP_ROUTES.verifyOtp, element: <VerifyOtpPage /> },
  { path: APP_ROUTES.resetPassword, element: <ResetPasswordPage /> },
]
