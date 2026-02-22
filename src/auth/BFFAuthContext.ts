import { createContext } from 'react'
import type { BFFAuthState } from './BFFAuthProvider'

export const BFFAuthContext = createContext<BFFAuthState | undefined>(undefined)
