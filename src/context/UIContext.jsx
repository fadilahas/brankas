import { createContext, useContext } from 'react'
// Lets any page open the Settings panel (e.g. the sync button when sync is not configured).
export const UIContext = createContext({ openSettings: () => {} })
export const useUI = () => useContext(UIContext)
