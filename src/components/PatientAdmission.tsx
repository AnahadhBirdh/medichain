import { useMemo, useState } from 'react'
import { useWallet } from '@txnlab/use-wallet-react'
import { useSnackbar } from 'notistack'
import { motion } from 'framer-motion'
import { useEmergencySystem } from '../hooks/useEmergencySystem'
import { CareSeverity, ReferralRecord } from '../types/emergency'
import { addAdmission, addReferral, loadRegistry, recommendHospital } from '../utils/emergencyRegistry'
import { bytesToHex, patientKeyToBytes32, shortAddress } from '../utils/patient'

const DEFAULT_LAT = 40.7128
const DEFAULT_LNG = -74.006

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

const FieldLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="text-xs font-mono mb-1.5" style={{ color: 'rgba(0,212,255,0.55)', letterSpacing: '0.1em' }}>
    {children}
  </div>
)

const SEVERITY_CONFIG: Record<CareSeverity, { label: string; color: string; bg: string; icon: string }> = {
  low: { label: 'Low', color: '#00FF88', bg: 'rgba(0,255,136,0.08)', icon: '🟢' },
  medium: { label: 'Medium', color: '#FFB800', bg: 'rgba(255,184,0,0.08)', icon: '🟡' },
  high: { label: 'High', color: '#FF3366', bg: 'rgba(255,51,102,0.08)', icon: '🔴' },
}

const PatientAdmission = () => {
  const { activeAddress } = useWallet()
  const { enqueueSnackbar } = useSnackbar()
  const { client, error: clientError } = useEmergencySystem()

  const [registryState, setRegistryState] = useState(loadRegistry())
  const [patientLabel, setPatientLabel] = useState('')
  const [medicalDataHash, setMedicalDataHash] = useState('')
  const [severity, setSeverity] = useState<CareSeverity>('medium')
  const [requiresSpecialist, setRequiresSpecialist] = useState(true)
  const [patientLat, setPatientLat] = useState(`${DEFAULT_LAT}`)
  const [patientLng, setPatientLng] = useState(`${DEFAULT_LNG}`)
  const [selectedHospital, setSelectedHospital] = useState('')
  const [isAdmitting, setIsAdmitting] = useState(false)
  const [isReferring, setIsReferring] = useState(false)

  const hospitals = useMemo(
    () => [...registryState.hospitals].sort((a, b) => b.availableBeds - a.availableBeds),
    [registryState.hospitals],
  )

  const recommendedHospital = useMemo(() => recommendHospital(
    registryState.hospitals,
    parseNumber(patientLat, DEFAULT_LAT),
    parseNumber(patientLng, DEFAULT_LNG),
    severity,
    requiresSpecialist,
  ), [registryState.hospitals, patientLat, patientLng, requiresSpecialist, severity])

  const onAdmitPatient = async () => {
    if (!activeAddress) { enqueueSnackbar('Connect wallet first.', { variant: 'warning' }); return }
    if (!client) { enqueueSnackbar(clientError ?? 'Client not ready.', { variant: 'error' }); return }
    if (!patientLabel.trim() || !medicalDataHash.trim()) { enqueueSnackbar('Patient label and medical hash required.', { variant: 'warning' }); return }

    setIsAdmitting(true)
    try {
      const patientHash = await patientKeyToBytes32(patientLabel)
      const result = await client.send.checkInPatient({ args: { patientHash, medicalDataHash } })
      const txId = safeResultTxId(result)
      setRegistryState(addAdmission({
        patientHashHex: bytesToHex(patientHash), patientLabel,
        admittedAt: new Date().toISOString(), hospitalAddress: activeAddress, medicalDataHash, severity,
      }))
      enqueueSnackbar(txId ? `Admitted on-chain: ${txId.slice(0, 12)}...` : 'Patient admitted.', { variant: 'success' })
    } catch {
      enqueueSnackbar('Admission failed.', { variant: 'error' })
    } finally {
      setIsAdmitting(false)
    }
  }

  const onRecommendHospital = () => {
    if (!recommendedHospital) { enqueueSnackbar('No suitable hospital found.', { variant: 'warning' }); return }
    setSelectedHospital(recommendedHospital.address)
    enqueueSnackbar(`Recommended: ${recommendedHospital.name}`, { variant: 'info' })
  }

  const onCreateReferral = async () => {
    if (!activeAddress) { enqueueSnackbar('Connect wallet first.', { variant: 'warning' }); return }
    if (!client) { enqueueSnackbar(clientError ?? 'Client not ready.', { variant: 'error' }); return }
    if (!selectedHospital) { enqueueSnackbar('Select destination hospital.', { variant: 'warning' }); return }
    if (!patientLabel.trim() || !medicalDataHash.trim()) { enqueueSnackbar('Patient and medical data required.', { variant: 'warning' }); return }

    setIsReferring(true)
    try {
      const patientHash = await patientKeyToBytes32(patientLabel)
      const result = await client.send.createReferral({ args: { toHospital: selectedHospital, patientHash, medicalDataHash } })
      const txId = safeResultTxId(result)
      const referralId = Number(result.return ?? -1)
      if (referralId >= 0) {
        const referral: ReferralRecord = {
          id: referralId, patientHashHex: bytesToHex(patientHash),
          fromHospital: activeAddress, toHospital: selectedHospital,
          medicalDataHash, status: 'Pending',
          timestamp: new Date().toISOString(), severity, lastTxId: txId,
        }
        setRegistryState(addReferral(referral))
      }
      enqueueSnackbar(txId ? `Referral created: ${txId.slice(0, 12)}...` : 'Referral submitted.', { variant: 'success' })
    } catch {
      enqueueSnackbar('Referral failed.', { variant: 'error' })
    } finally {
      setIsReferring(false)
    }
  }

  const sevCfg = SEVERITY_CONFIG[severity]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="section-label mb-1">Patient Management</div>
        <h2 className="text-3xl font-bold text-white">Emergency Admission</h2>
        <p className="text-sm mt-1" style={{ color: 'rgba(203,213,225,0.5)' }}>
          Record patient intake and referrals — only hashed metadata is stored on-chain
        </p>
      </div>

      {clientError && (
        <div className="p-4 rounded-xl text-sm" style={{ background: 'rgba(255,184,0,0.06)', border: '1px solid rgba(255,184,0,0.2)', color: '#FFB800' }}>
          ⚠ {clientError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Main Form */}
        <motion.div
          className="holo-card p-6 xl:col-span-2 space-y-5"
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        >
          <div>
            <div className="section-label mb-1">Patient Information</div>
            <h3 className="text-lg font-semibold text-white">Admission Details</h3>
          </div>

          <div>
            <FieldLabel>PATIENT REFERENCE ID</FieldLabel>
            <input className="neo-input input w-full" placeholder="e.g. ER-2026-0091"
              value={patientLabel} onChange={(e) => setPatientLabel(e.target.value)} />
          </div>

          <div>
            <FieldLabel>MEDICAL DATA HASH (IPFS CID / DIGEST)</FieldLabel>
            <input className="neo-input input w-full font-mono text-sm" placeholder="QmYwAPJzv5CZsnA..."
              value={medicalDataHash} onChange={(e) => setMedicalDataHash(e.target.value)} />
          </div>

          {/* Severity selector */}
          <div>
            <FieldLabel>SEVERITY LEVEL</FieldLabel>
            <div className="flex gap-3">
              {(['low', 'medium', 'high'] as CareSeverity[]).map((s) => {
                const cfg = SEVERITY_CONFIG[s]
                const active = severity === s
                return (
                  <button key={s} onClick={() => setSeverity(s)}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300"
                    style={{
                      background: active ? cfg.bg : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${active ? cfg.color + '50' : 'rgba(255,255,255,0.06)'}`,
                      color: active ? cfg.color : 'rgba(203,213,225,0.4)',
                      boxShadow: active ? `0 0 20px ${cfg.color}20` : 'none',
                    }}>
                    {cfg.icon} {cfg.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Location */}
          <div className="grid grid-cols-2 gap-3">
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

          {/* Specialist toggle */}
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" className="neo-toggle" checked={requiresSpecialist}
              onChange={(e) => setRequiresSpecialist(e.target.checked)} />
            <span className="text-sm" style={{ color: 'rgba(203,213,225,0.7)' }}>Requires specialist care</span>
          </label>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3 pt-2">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="neo-btn neo-btn-primary px-6 py-3 text-sm font-semibold" style={{ borderRadius: '10px' }}
              disabled={!activeAddress || isAdmitting} onClick={onAdmitPatient}>
              {isAdmitting
                ? <span className="flex items-center gap-2"><span className="neo-spinner" /> Submitting…</span>
                : '✚ Admit Patient On-Chain'}
            </motion.button>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="neo-btn px-6 py-3 text-sm font-semibold" style={{ borderRadius: '10px' }}
              onClick={onRecommendHospital}>
              🤖 Recommend Hospital
            </motion.button>
          </div>

          <div className="neon-divider" />

          {/* Referral section */}
          <div>
            <div className="section-label mb-3">Transfer Patient</div>
            <FieldLabel>SELECT DESTINATION HOSPITAL</FieldLabel>
            <select className="neo-select select w-full mb-4" value={selectedHospital}
              onChange={(e) => setSelectedHospital(e.target.value)}>
              <option value="">Choose destination hospital…</option>
              {hospitals.map((h) => (
                <option key={h.address} value={h.address}>
                  {h.name} — {h.availableBeds} beds {h.hasSpecialist ? '· Specialist' : ''}
                </option>
              ))}
            </select>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="neo-btn w-full py-3 text-sm font-semibold" style={{ borderRadius: '10px', color: '#00FF88', border: '1px solid rgba(0,255,136,0.3)' }}
              disabled={!activeAddress || isReferring} onClick={onCreateReferral}>
              {isReferring
                ? <span className="flex items-center justify-center gap-2"><span className="neo-spinner" /> Submitting…</span>
                : '🚑 Create On-Chain Referral'}
            </motion.button>
          </div>
        </motion.div>

        {/* Right panel */}
        <div className="space-y-5">
          {/* Recommendation card */}
          <motion.div
            className="holo-card scan-card p-5"
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="section-label mb-3">AI Recommendation</div>
            {recommendedHospital ? (
              <div className="space-y-3">
                <div className="text-base font-bold text-white">{recommendedHospital.name}</div>
                <div className="text-xs" style={{ color: 'rgba(0,212,255,0.6)' }}>{recommendedHospital.location}</div>
                <div className="neon-divider" />
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span style={{ color: 'rgba(203,213,225,0.5)' }}>Available Beds</span>
                    <span className="font-display font-bold" style={{ color: '#00FF88' }}>{recommendedHospital.availableBeds}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span style={{ color: 'rgba(203,213,225,0.5)' }}>Specialist</span>
                    <span style={{ color: recommendedHospital.hasSpecialist ? '#00FF88' : '#FF3366' }}>
                      {recommendedHospital.hasSpecialist ? '✔ Available' : '✖ None'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span style={{ color: 'rgba(203,213,225,0.5)' }}>Address</span>
                    <span className="font-mono text-xs" style={{ color: 'rgba(0,212,255,0.6)' }}>{shortAddress(recommendedHospital.address)}</span>
                  </div>
                </div>
                <button onClick={() => setSelectedHospital(recommendedHospital.address)}
                  className="neo-btn neo-btn-success w-full py-2 text-xs font-semibold mt-2" style={{ borderRadius: '8px' }}>
                  Select This Hospital →
                </button>
              </div>
            ) : (
              <div className="text-center py-6">
                <div className="text-3xl mb-2 opacity-40">🏥</div>
                <div className="text-sm" style={{ color: 'rgba(203,213,225,0.3)' }}>
                  Click "Recommend Hospital" to find the best match
                </div>
              </div>
            )}
          </motion.div>

          {/* Recent admissions */}
          <motion.div
            className="holo-card p-5"
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="section-label mb-3">Recent Admissions</div>
            <div className="space-y-3">
              {registryState.admissions.slice(0, 4).length === 0 ? (
                <div className="text-xs text-center py-4" style={{ color: 'rgba(203,213,225,0.3)' }}>No admissions yet</div>
              ) : (
                registryState.admissions.slice(0, 4).map((a) => {
                  const cfg = SEVERITY_CONFIG[a.severity as CareSeverity] ?? SEVERITY_CONFIG.medium
                  return (
                    <div key={`${a.patientHashHex}-${a.admittedAt}`}
                      className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="text-sm font-semibold text-white">{a.patientLabel}</div>
                        <span style={{ color: cfg.color, fontSize: 11 }}>{cfg.icon} {cfg.label}</span>
                      </div>
                      <div className="text-xs font-mono" style={{ color: 'rgba(0,212,255,0.4)' }}>
                        {new Date(a.admittedAt).toLocaleTimeString()}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </motion.div>

          {/* Severity legend */}
          <motion.div
            className="holo-card p-5"
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="section-label mb-3">Current Severity</div>
            <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: sevCfg.bg, border: `1px solid ${sevCfg.color}30` }}>
              <span className="text-2xl">{sevCfg.icon}</span>
              <div>
                <div className="font-bold" style={{ color: sevCfg.color }}>{sevCfg.label} Priority</div>
                <div className="text-xs mt-0.5" style={{ color: 'rgba(203,213,225,0.5)' }}>
                  {severity === 'high' ? 'Immediate specialist required' : severity === 'medium' ? 'Prompt attention needed' : 'Stable, routine care'}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default PatientAdmission
