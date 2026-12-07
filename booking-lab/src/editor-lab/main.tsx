import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import { mount } from '../mount'
import App from './App'

const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
mount(<QueryClientProvider client={client}><BrowserRouter basename="/editor-lab"><App /></BrowserRouter></QueryClientProvider>)
