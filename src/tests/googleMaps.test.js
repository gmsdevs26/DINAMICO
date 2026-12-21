import { describe, expect, it, vi } from 'vitest'
import {
  buildDestination,
  buildGoogleMapsUrl,
  openGoogleMaps
} from '../services/navigation/googleMaps'

const addressDelivery = {
  street: 'Rua das Palmeiras',
  number: '120',
  complement: 'Loja 2',
  district: 'Centro',
  city: 'Campo Bom',
  state: 'RS',
  zip: '93700-000',
  latitude: '',
  longitude: ''
}

describe('integração gratuita com Google Maps', () => {
  it('prioriza coordenadas válidas como destino', () => {
    const delivery = { ...addressDelivery, latitude: '-29.6783', longitude: '-51.0567' }

    expect(buildDestination(delivery)).toBe('-29.6783,-51.0567')
  })

  it('usa o endereço completo quando não há coordenadas', () => {
    expect(buildDestination(addressDelivery)).toBe(
      'Rua das Palmeiras, 120 — Loja 2, Centro, Campo Bom - RS, CEP 93700-000, Brasil'
    )
  })

  it('usa o endereço em texto livre quando não há campos estruturados', () => {
    expect(buildDestination({ addressText: '  Rua Nova, 55 - Centro, Campo Bom - RS  ' })).toBe(
      'Rua Nova, 55 - Centro, Campo Bom - RS'
    )
    expect(buildDestination({ ...addressDelivery, addressText: 'Rua Nova, 55' })).toContain(
      'Rua das Palmeiras, 120'
    )
  })

  it('ignora coordenadas inválidas e usa o endereço', () => {
    const delivery = { ...addressDelivery, latitude: '999', longitude: '-51.05' }

    expect(buildDestination(delivery)).toContain('Rua das Palmeiras, 120')
  })

  it('gera URL oficial gratuita com encodeURIComponent e parâmetros corretos', () => {
    const delivery = {
      ...addressDelivery,
      street: 'Rua A & B',
      latitude: '-29.6783',
      longitude: '-51.0567'
    }

    const url = buildGoogleMapsUrl(delivery)

    expect(url).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-29.6783%2C-51.0567&travelmode=driving&dir_action=navigate'
    )

    const addressUrl = buildGoogleMapsUrl({ ...addressDelivery, street: 'Rua A & B' })
    expect(addressUrl).toContain('destination=Rua%20A%20%26%20B%2C%20120')
    expect(addressUrl).not.toContain('Rua A & B')
  })

  it('lança erro quando não há endereço nem coordenadas', () => {
    expect(() => buildGoogleMapsUrl({})).toThrow(/não possui endereço ou coordenadas/i)
  })

  it('abre a URL em uma nova aba com noopener e noreferrer', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const delivery = { ...addressDelivery, latitude: '-29.6783', longitude: '-51.0567' }

    const url = openGoogleMaps(delivery)

    expect(openSpy).toHaveBeenCalledWith(url, '_blank', 'noopener,noreferrer')
  })
})
