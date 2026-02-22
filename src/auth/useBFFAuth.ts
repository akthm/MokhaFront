import { useContext } from 'react'
import { BFFAuthContext } from './BFFAuthContext'
import type { BFFAuthState } from './BFFAuthProvider'

export function useBFFAuth(): BFFAuthState {
  const context = useContext(BFFAuthContext)
  if (context === undefined) {
    throw new Error('useBFFAuth must be used within a BFFAuthProvider')
  }
  return context
}
