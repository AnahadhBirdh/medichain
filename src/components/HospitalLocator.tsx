import { useMemo, useState } from 'react'
import { useWallet } from '@txnlab/use-wallet-react'
import { useSnackbar } from 'notistack'
import { motion, AnimatePresence } from 'framer-motion'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import L from 'leaflet'
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'
import 'leaflet/dist/leaflet.css'
import { useEmergencySystem } from '../hooks/useEmergencySystem'
import { HospitalRecord } from '../types/emergency'
import { haversineKm, loadRegistry, upsertHospital } from '../utils/emergencyRegistry'
import { shortAddress } from '../utils/patient'

L.Marker.prototype.options.icon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

const DEFAULT_CENTER: [number, number] = [40.7128, -74.006]

const parseNumber = (value: string, fallback: number) => {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const safeResultTxId = (result: unknown): string | undefined => {
  if (!result || typeof result !== 'object') return undefined
  const record = result as Record<string, unknown>
  const txIds = record.txIds
  if (Array.isArray(txIds) && typeof txIds[0] === 'string') return txIds[0]
  const tx = record.transaction as { txID?: string } | undefined
  return tx?.txID
}

const coordsFromAddress = (address: string): [number, number] => {
  const seed = address.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const latOffset = ((seed % 200) - 100) / 1000
  const lngOffset = (((seed / 3) % 200) - 100) / 1000
  return [DEFAULT_CENTER[0] + latOffset, DEFAULT_CENTER[1] + lngOffset]
}

const FieldLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="text-xs font-mono mb-1.5" style={{ color: 'rgba(0,212,255,0.55)', letterSpacing: '0.1em' }}>
    {children}
  </div>
)

const HospitalLocator = () => {
  const { activeAddress } = useWallet()
  const { enqueueSnackbar } = useSnackbar()
  const { client, error: clientError } = useEmergencySystem()

  const [registryState, setRegistryState] = useState(loadRegistry())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  const [name, setName] = useState('')
  const [locationLabel, setLocationLabel] = useState('')
  const [beds, setBeds] = useState('15')
  const [lat, setLat] = useState(`${DEFAULT_CENTER[0]}`)
  const [lng, setLng] = useState(`${DEFAULT_CENTER[1]}`)
  const [hasSpecialist, setHasSpecialist] = useState(true)

  const [patientLat, setPatientLat] = useState(`${DEFAULT_CENTER[0]}`)
  const [patientLng, setPatientLng] = useState(`${DEFAULT_CENTER[1]}`)

  const hospitals = useMemo(() => {
    const pLat = parseNumber(patientLat, DEFAULT_CENTER[0])
    const pLng = parseNumber(patientLng, DEFAULT_CENTER[1])
    return [...registryState.hospitals]
      .map((h) => ({ ...h, distanceKm: haversineKm(pLat, pLng, h.lat, h.lng) }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
  }, [registryState.hospitals, patientLat, patientLng])

  const mapCenter: [number, number] = [
    parseNumber(patientLat, DEFAULT_CENTER[0]),
    parseNumber(patientLng, DEFAULT_CENTER[1]),
  ]

  const onRegisterHospital = async () => {
    if (!activeAddress) { enqueueSnackbar('Connect wallet first.', { variant: 'warning' }); return }
    if (!client) { enqueueSnackbar(clientError ?? 'Contract client not ready.', { variant: 'error' }); return }
    if (!name.trim() || !locationLabel.trim()) { enqueueSnackbar('Name and location required.', { variant: 'warning' }); return }

    setIsSubmitting(true)
    try {
      const parsedBeds = Math.max(0, parseInt(beds, 10) || 0)
      const result = await client.send.registerHospital({
        args: { name: name.trim(), location: locationLabel.trim(), availableBeds: BigInt(parsedBeds), hasSpecialist },
      })
      const txId = safeResultTxId(result)
      const record: HospitalRecord = {
        address: activeAddress, name: name.trim(), location: locationLabel.trim(),
        availableBeds: parsedBeds, hasSpecialist,
        lat: parseNumber(lat, DEFAULT_CENTER[0]), lng: parseNumber(lng, DEFAULT_CENTER[1]),
        updatedAt: new Date().toISOString(), source: 'local', lastTxId: txId,
      }
      setRegistryState(upsertHospital(record))
      enqueueSnackbar(txId ? `Registered on-chain: ${txId.slice(0, 12)}...` : 'Hospital registered.', { variant: 'success' })
    } catch {
      enqueueSnackbar('Registration failed.', { variant: 'error' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const onSyncFromChain = async () => {
    if (!client) { enqueueSnackbar(clientError ?? 'Client not ready.', { variant: 'error' }); return }
    setIsSyncing(true)
    try {
      const map = await client.state.box.hospitals.getMap()
      map.forEach((value, address) => {
        const [dLat, dLng] = coordsFromAddress(address)
        const existing = registryState.hospitals.find((h) => h.address === address)
        upsertHospital({
          address, name: value.name, location: value.location,
          availableBeds: Number(value.availableBeds), hasSpecialist: value.hasSpecialist,
          lat: existing?.lat ?? dLat, lng: existing?.lng ?? dLng,
          updatedAt: new Date().toISOString(), source: 'onchain', lastTxId: existing?.lastTxId,
        })
      })
      setRegistryState(loadRegistry())
      enqueueSnackbar('Synced from Algorand.', { variant: 'success' })
    } catch {
      enqueueSnackbar('Sync failed.', { variant: 'error' })
    } finally {
      setIsSyncing(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="section-label mb-1">Hospital Network</div>
          <h2 className="text-3xl font-bold text-white">Emergency Hospital Locator</h2>
          <p className="text-sm mt-1" style={{ color: 'rgba(203,213,225,0.5)' }}>
            Register live capacity on Algorand and route emergencies instantly
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="neo-btn px-6 py-2.5 text-sm font-semibold"
          style={{ borderRadius: '10px' }}
          disabled={isSyncing || !client}
          onClick={onSyncFromChain}
        >
          {isSyncing ? (
            <span className="flex items-center gap-2"><span className="neo-spinner" /> Syncing…</span>
          ) : (
            <span className="flex items-center gap-2">⟳ Sync from Chain</span>
          )}
        </motion.button>
      </div>

      {clientError && (
        <motion.div
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl text-sm"
          style={{ background: 'rgba(255,184,0,0.06)', border: '1px solid rgba(255,184,0,0.25)', color: '#FFB800' }}
        >
          ⚠ {clientError}
        </motion.div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Register Form */}
        <motion.div
          className="holo-card p-6 scan-card space-y-4"
          initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}
        >
          <div>
            <div className="section-label mb-1">Register Hospital</div>
            <h3 className="text-lg font-semibold text-white">Add to Network</h3>
          </div>

          <div>
            <FieldLabel>HOSPITAL NAME</FieldLabel>
            <input className="neo-input input w-full" placeholder="e.g. City General Hospital"
              value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div>
            <FieldLabel>LOCATION</FieldLabel>
            <input className="neo-input input w-full" placeholder="e.g. Downtown, New York"
              value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <FieldLabel>BEDS</FieldLabel>
              <input className="neo-input input w-full" placeholder="15" value={beds} onChange={(e) => setBeds(e.target.value)} />
            </div>
            <div>
              <FieldLabel>LAT</FieldLabel>
              <input className="neo-input input w-full" placeholder="40.71" value={lat} onChange={(e) => setLat(e.target.value)} />
            </div>
            <div>
              <FieldLabel>LNG</FieldLabel>
              <input className="neo-input input w-full" placeholder="-74.00" value={lng} onChange={(e) => setLng(e.target.value)} />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer py-2">
            <input type="checkbox" className="neo-toggle" checked={hasSpecialist}
              onChange={(e) => setHasSpecialist(e.target.checked)} />
            <span className="text-sm" style={{ color: 'rgba(203,213,225,0.7)' }}>Specialist available</span>
          </label>

          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="neo-btn neo-btn-primary w-full py-3 font-semibold text-sm"
            style={{ borderRadius: '10px' }}
            disabled={!activeAddress || isSubmitting}
            onClick={onRegisterHospital}
          >
            {isSubmitting
              ? <span className="flex items-center justify-center gap-2"><span className="neo-spinner" /> Submitting…</span>
              : '⛓ Register on Algorand'}
          </motion.button>

          {!activeAddress && (
            <p className="text-xs text-center" style={{ color: 'rgba(255,184,0,0.6)' }}>
              Connect wallet to register
            </p>
          )}
        </motion.div>

        {/* Map */}
        <motion.div
          className="holo-card p-5 xl:col-span-2"
          initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
        >
          <div className="section-label mb-3">Patient Location</div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <FieldLabel>PATIENT LATITUDE</FieldLabel>
              <input className="neo-input input w-full" placeholder="40.7128"
                value={patientLat} onChange={(e) => setPatientLat(e.target.value)} />
            </div>
            <div>
              <FieldLabel>PATIENT LONGITUDE</FieldLabel>
              <input className="neo-input input w-full" placeholder="-74.0060"
                value={patientLng} onChange={(e) => setPatientLng(e.target.value)} />
            </div>
          </div>

          <div className="dark-map-container rounded-2xl overflow-hidden" style={{ height: 380, border: '1px solid rgba(0,212,255,0.15)' }}>
            <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />
              {hospitals.map((h) => (
                <Marker key={h.address} position={[h.lat, h.lng]}>
                  <Popup>
                    <div style={{ background: 'transparent', color: '#E2E8F0', minWidth: 160 }}>
                      <div className="font-bold text-sm mb-1">{h.name}</div>
                      <div className="text-xs mb-1" style={{ color: 'rgba(0,212,255,0.7)' }}>{h.location}</div>
                      <div className="text-xs">🛏 {h.availableBeds} beds available</div>
                      <div className="text-xs">{h.hasSpecialist ? '✔ Specialist on duty' : '✖ No specialist'}</div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </motion.div>
      </div>

      {/* Hospital Table */}
      <motion.div
        className="holo-card overflow-hidden"
        initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="px-6 py-4" style={{ borderBottom: '1px solid rgba(0,212,255,0.08)' }}>
          <div className="section-label mb-0.5">Network Directory</div>
          <div className="text-lg font-semibold text-white">Available Hospitals</div>
        </div>

        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>Hospital</th>
                <th>Address</th>
                <th>Beds</th>
                <th>Specialist</th>
                <th>Distance</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {hospitals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12" style={{ color: 'rgba(203,213,225,0.3)' }}>
                    <div className="text-3xl mb-2">🏥</div>
                    <div className="text-sm">No hospitals yet. Register one or sync from chain.</div>
                  </td>
                </tr>
              ) : (
                hospitals.map((h, i) => (
                  <motion.tr key={h.address}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: h.availableBeds > 0 ? '#00FF88' : '#FF3366', boxShadow: `0 0 8px ${h.availableBeds > 0 ? 'rgba(0,255,136,0.6)' : 'rgba(255,51,102,0.6)'}` }} />
                        <div>
                          <div className="font-semibold text-white text-sm">{h.name}</div>
                          <div className="text-xs" style={{ color: 'rgba(0,212,255,0.5)' }}>{h.location}</div>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono text-xs" style={{ color: 'rgba(0,212,255,0.6)' }}>
                      {shortAddress(h.address)}
                    </td>
                    <td>
                      <span className="font-display font-bold text-base"
                        style={{ color: h.availableBeds > 10 ? '#00FF88' : h.availableBeds > 0 ? '#FFB800' : '#FF3366' }}>
                        {h.availableBeds}
                      </span>
                    </td>
                    <td>
                      <span className={h.hasSpecialist ? 'badge-green' : 'badge-red'}>
                        {h.hasSpecialist ? '✔ Yes' : '✖ No'}
                      </span>
                    </td>
                    <td>
                      <span className="font-mono text-sm" style={{ color: 'rgba(203,213,225,0.6)' }}>
                        {h.distanceKm.toFixed(1)} km
                      </span>
                    </td>
                    <td>
                      <span className={h.source === 'onchain' ? 'badge-cyan' : 'badge-yellow'}>
                        {h.source === 'onchain' ? '⛓ On-Chain' : '◎ Local'}
                      </span>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}

export default HospitalLocator
