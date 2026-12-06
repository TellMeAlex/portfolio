import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from './LanguageContext'
import { useLang } from './useLang'

const STORAGE_KEY = 'tellmealex:lang'

const LanguageProbe = () => {
  const { lang, setLang } = useLang()

  return (
    <>
      <output data-testid="language">{lang}</output>
      <button type="button" onClick={() => setLang('en')}>
        Set English
      </button>
    </>
  )
}

const renderProvider = () =>
  render(
    <LanguageProvider>
      <LanguageProbe />
    </LanguageProvider>
  )

const setBrowserLanguage = (language: string): void => {
  Object.defineProperty(window.navigator, 'language', {
    configurable: true,
    value: language,
  })
}

describe('LanguageProvider', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.lang = ''
    setBrowserLanguage('es-ES')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('uses the stored language before the browser language', () => {
    window.localStorage.setItem(STORAGE_KEY, 'en')
    setBrowserLanguage('es-ES')

    renderProvider()

    expect(screen.getByTestId('language')).toHaveTextContent('en')
  })

  it('detects English from an English browser language when storage is empty', () => {
    setBrowserLanguage('en-GB')

    renderProvider()

    expect(screen.getByTestId('language')).toHaveTextContent('en')
  })

  it('detects Spanish from a non-English browser language when storage is empty', () => {
    setBrowserLanguage('fr-FR')

    renderProvider()

    expect(screen.getByTestId('language')).toHaveTextContent('es')
  })

  it('ignores a stored language that is not supported', () => {
    window.localStorage.setItem(STORAGE_KEY, 'fr')
    setBrowserLanguage('en-US')

    renderProvider()

    expect(screen.getByTestId('language')).toHaveTextContent('en')
  })

  it('persists language changes and mirrors them to the html lang attribute', async () => {
    const user = userEvent.setup()
    renderProvider()

    await user.click(screen.getByRole('button', { name: 'Set English' }))

    await waitFor(() => {
      expect(window.localStorage.getItem(STORAGE_KEY)).toBe('en')
      expect(document.documentElement.lang).toBe('en')
    })
  })

  it('keeps working in memory when localStorage throws', async () => {
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable')
    })
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable')
    })
    setBrowserLanguage('es-ES')

    renderProvider()
    expect(screen.getByTestId('language')).toHaveTextContent('es')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Set English' }))

    expect(screen.getByTestId('language')).toHaveTextContent('en')
    expect(document.documentElement.lang).toBe('en')
  })
})
