import { createContext, useContext } from 'react'
// Lets any page open Settings / Security health / Scan / Search or an entry.
export const UIContext = createContext({})
export const useUI = () => useContext(UIContext)
