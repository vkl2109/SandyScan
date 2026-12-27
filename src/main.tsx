import { QueryClient,QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { createTheme, MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';

const client=new QueryClient({defaultOptions:{mutations:{retry:false,gcTime:0},queries:{gcTime:0}}})
const theme = createTheme({
  /** Put your mantine theme override here */
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme}>
      <Notifications position="top-right"/>
      <QueryClientProvider client={client}><App /></QueryClientProvider>
    </MantineProvider>
  </StrictMode>,
)
