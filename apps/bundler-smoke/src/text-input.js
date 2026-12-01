import '@pathableai/react/styles.css'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { TextInput } from '@pathableai/react'

createRoot(document.getElementById('root')).render(
  createElement(TextInput, { label: 'Name', name: 'name' }),
)
