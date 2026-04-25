import { useMemo, useState, useEffect, useRef } from 'react'
import { useWallet } from '@txnlab/use-wallet-react'
import { useSnackbar } from 'notistack'
import { motion, AnimatePresence } from 'framer-motion'
import { useEmergencySystem } from '../hooks/useEmergencySystem'
import { addReferral, loadRegistry, updateReferralStatus, upsertHospital } from '../utils/emergencyRegistry'
import { bytesToHex, shortAddress } from '../utils/patient'

const safeResultTxId = (result: unknown): string | undefined => {
  if (!result || typeof result !== 'object') return undefined
  const record = result as Record<string, unknown>
  const txIds = record.txIds
  if (Array.isArray(txIds) && typeof txIds[0] === 'string') return txIds[0]
  const tx = record.transaction as { txID?: string } | undefined
  return tx?.txID
}

// ── Animated Stat Card ──────────────────────────────────────────────
const StatCard = ({ label, value, unit, icon, color, delay }: {
  label: string; value: string | number; unit?: string; icon: string; color: string; delay: number
}) => {
  const [displayed, setDisplayed] = useState(0)
  const started = useRef(false)
  const ref = useRef<HTMLDivElement>(null)
  const numValue = typeof value === 'number' ? value : parseInt(String(value), 10)
  const isNum = !isNaN(numValue)

  useEffect(() => {
    const el = ref.current
    if (!el || !isNum) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true
        const dur = 1200
        const start = Date.now()
        const tick = () => {
          const p = Math.min((Date.now() - start) / dur, 1)
          const eased = 1 - Math.pow(1 - p, 3)
          setDisplayed(Math.round(eased * numValue))
          if (p < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [numValue, isNum])

  return (
    <motion.div ref={ref} className="holo-card p-6"
      initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}>
      <div className="flex items-start justify-between mb-4">
        <div className="text-2xl w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
          {icon}
        </div>
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
      </div>
      <div className="font-display font-black text-4xl mb-1"
        style={{ background: `linear-gradient(135deg, ${color}, white)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
        {isNum ? displayed.toLocaleString() : value}{unit}
      </div>
      <div className="text-xs font-mono tracking-wider" style={{ color: 'rgba(203,213,225,0.45)', letterSpacing: '0.1em' }}>
        {label.toUpperCase()}
      </div>
      <div className="neo-progress mt-4">
        <motion.div className="neo-progress-bar"
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, (numValue / 50) * 100)}%` }}
          transition={{ duration: 1.2, delay: delay + 0.3, ease: [0.23, 1, 0.32, 1] }} />
      </div>
    </motion.div>
  )
}

// ── Main Dashboard ──────────────────────────────────────────────────
const Dashboard = () => {
  const { activeAddress } = useWallet()
  const { enqueueSnackbar } = useSnackbar()
  const { client, error: clientError } = useEmergencySystem()

  const [registryState, setRegistryState] = useState(loadRegistry())
  const [beds, setBeds] = useState('10')
  const [hasSpecialist, setHasSpecialist] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  const currentHospital = useMemo(
    () => registryState.hospitals.find((h) => h.address === activeAddress),
    [registryState.hospitals, activeAddress],
  )
  const incomingReferrals = useMemo(
    () => registryState.referrals.filter((r) => r.toHospital === activeAddress),
    [registryState.referrals, activeAddress],
  )
  const pendingCount = incomingReferrals.filter((r) => r.status === 'Pending').length

  const onUpdateStatus = async () => {
    if (!activeAddress) { enqueueSnackbar('Connect wallet.', { variant: 'warning' }); return }
    if (!client) { enqueueSnackbar(clientError ?? 'Client not ready.', { variant: 'error' }); return }
    if (!currentHospital) { enqueueSnackbar('Register hospital first.', { variant: 'warning' }); return }

    setIsUpdating(true)
    try {
      const parsedBeds = Math.max(0, parseInt(beds, 10) || 0)
      const result = await client.send.updateHospitalStatus({ args: { availableBeds: BigInt(parsedBeds), hasSpecialist } })
      const txId = safeResultTxId(result)
      setRegistryState(upsertHospital({ ...currentHospital, availableBeds: parsedBeds, hasSpecialist, updatedAt: new Date().toISOString(), lastTxId: txId }))
      enqueueSnackbar(txId ? `Updated: ${txId.slice(0, 12)}...` : 'Status updated.', { variant: 'success' })
    } catch {
      enqueueSnackbar('Update failed.', { variant: 'error' })
    } finally {
      setIsUpdating(false)
    }
  }

  const onRespondReferral = async (referralId: number, accept: boolean) => {
    if (!client) { enqueueSnackbar(clientError ?? 'Client not ready.', { variant: 'error' }); return }
    try {
      const result = await client.send.respondToReferral({ args: { referralId, accept } })
      const txId = safeResultTxId(result)
      setRegistryState(updateReferralStatus(referralId, accept ? 'Accepted' : 'Rejected', txId))
      enqueueSnackbar(`Referral ${accept ? 'accepted' : 'rejected'}.`, { variant: accept ? 'success' : 'info' })
    } catch {
      enqueueSnackbar('Response failed.', { variant: 'error' })
    }
  }

  const onSyncReferrals = async () => {
    if (!client) { enqueueSnackbar(clientError ?? 'Client not ready.', { variant: 'error' }); return }
    setIsSyncing(true)
    try {
      const counter = await client.state.global.referralCounter()
      const max = Number(counter ?? 0n)
      for (let id = 0; id < max; id++) {
        const referral = await client.state.box.referrals.value(id)
        if (!referral) continue
        const existing = registryState.referrals.find((r) => r.id === id)
        addReferral({
          id, patientHashHex: bytesToHex(referral.patientHash),
          fromHospital: referral.fromHospital, toHospital: referral.toHospital,
          medicalDataHash: referral.medicalDataHash, status: referral.status as 'Pending' | 'Accepted' | 'Rejected',
          timestamp: existing?.timestamp ?? `round-${referral.timestamp.toString()}`,
          severity: existing?.severity ?? 'medium', lastTxId: existing?.lastTxId,
        })
      }
      setRegistryState(loadRegistry())
      enqueueSnackbar('Referrals synced from Algorand.', { variant: 'success' })
    } catch {
      enqueueSnackbar('Sync failed.', { variant: 'error' })
    } finally {
      setIsSyncing(false)
    }
  }

  const REFERRAL_STATUS_CONFIG = {
    Accepted: { color: '#00FF88', badge: 'badge-green', label: 'Accepted' },
    Rejected: { color: '#FF3366', badge: 'badge-red', label: 'Rejected' },
    Pending: { color: '#FFB800', badge: 'badge-yellow', label: 'Pending' },
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="section-label mb-1">Operations Center</div>
          <h2 className="text-3xl font-bold text-white">Hospital Dashboard</h2>
          <p className="text-sm mt-1" style={{ color: 'rgba(203,213,225,0.5)' }}>
            Manage live capacity and process incoming referrals
          </p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          className="neo-btn px-6 py-2.5 text-sm font-semibold" style={{ borderRadius: '10px' }}
          disabled={isSyncing || !client} onClick={onSyncReferrals}>
          {isSyncing
            ? <span className="flex items-center gap-2"><span className="neo-spinner" /> Syncing…</span>
            : '⟳ Sync Referrals'}
        </motion.button>
      </div>

      {clientError && (
        <div className="p-4 rounded-xl text-sm" style={{ background: 'rgba(255,184,0,0.06)', border: '1px solid rgba(255,184,0,0.2)', color: '#FFB800' }}>
          ⚠ {clientError}
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Connected Hospital" value={currentHospital ? 1 : 0} icon="🏥" color="#00D4FF" delay={0}
          unit={currentHospital ? '' : ''} />
        <StatCard label="Available Beds" value={currentHospital?.availableBeds ?? 0} icon="🛏" color="#00FF88" delay={0.1} />
        <StatCard label="Incoming Referrals" value={incomingReferrals.length} icon="🚑" color="#FFB800" delay={0.2} />
        <StatCard label="Pending Review" value={pendingCount} icon="⏳" color="#FF3366" delay={0.3} />
      </div>

      {/* Hospital identity banner */}
      <motion.div className="holo-card scan-card p-5 flex items-center gap-5"
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 animate-heartbeat"
          style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)' }}>
          🏥
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-lg font-bold text-white mb-0.5">
            {currentHospital?.name ?? 'Hospital Not Registered'}
          </div>
          <div className="text-xs font-mono" style={{ color: 'rgba(0,212,255,0.5)' }}>
            {activeAddress ? shortAddress(activeAddress) : 'Wallet not connected'}
          </div>
          {currentHospital && (
            <div className="text-xs mt-1" style={{ color: 'rgba(203,213,225,0.4)' }}>{currentHospital.location}</div>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          <div className="font-display font-black text-3xl gradient-text">{currentHospital?.availableBeds ?? '—'}</div>
          <div className="text-xs font-mono" style={{ color: 'rgba(203,213,225,0.4)' }}>BEDS LIVE</div>
          {currentHospital && (
            <div className="mt-1">
              <span className={currentHospital.hasSpecialist ? 'badge-green' : 'badge-red'}>
                {currentHospital.hasSpecialist ? '✔ Specialist' : '✖ No Specialist'}
              </span>
            </div>
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Update Capacity */}
        <motion.div className="holo-card p-6 space-y-4"
          initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>
          <div>
            <div className="section-label mb-1">Live Capacity</div>
            <h3 className="text-lg font-semibold text-white">Update Status</h3>
          </div>

          <div>
            <div className="text-xs font-mono mb-1.5" style={{ color: 'rgba(0,212,255,0.55)', letterSpacing: '0.1em' }}>AVAILABLE BEDS</div>
            <input className="neo-input input w-full" placeholder="Number of beds"
              value={beds} onChange={(e) => setBeds(e.target.value)} />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" className="neo-toggle" checked={hasSpecialist}
              onChange={(e) => setHasSpecialist(e.target.checked)} />
            <span className="text-sm" style={{ color: 'rgba(203,213,225,0.7)' }}>Specialist on duty</span>
          </label>

          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="neo-btn neo-btn-primary w-full py-3 text-sm font-semibold" style={{ borderRadius: '10px' }}
            disabled={!activeAddress || isUpdating} onClick={onUpdateStatus}>
            {isUpdating
              ? <span className="flex items-center justify-center gap-2"><span className="neo-spinner" /> Updating…</span>
              : '⛓ Broadcast On-Chain Update'}
          </motion.button>

          {!activeAddress && (
            <p className="text-xs text-center" style={{ color: 'rgba(255,184,0,0.6)' }}>Connect wallet to update</p>
          )}

          <div className="neon-divider" />

          {/* Algorand block info */}
          <div className="p-3 rounded-xl" style={{ background: 'rgba(0,212,255,0.03)', border: '1px solid rgba(0,212,255,0.08)' }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-mono" style={{ color: 'rgba(0,212,255,0.5)' }}>ALGORAND TESTNET</span>
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            </div>
            <div className="text-xs" style={{ color: 'rgba(203,213,225,0.35)' }}>
              Hospital state is stored in Algorand box storage. Each update is an on-chain transaction.
            </div>
          </div>
        </motion.div>

        {/* Referral Queue */}
        <motion.div className="holo-card xl:col-span-2 overflow-hidden"
          initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>
          <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(0,212,255,0.08)' }}>
            <div>
              <div className="section-label mb-0.5">Incoming Queue</div>
              <div className="text-lg font-semibold text-white">Referral Management</div>
            </div>
            {pendingCount > 0 && (
              <div className="px-3 py-1 rounded-full text-xs font-bold animate-pulse"
                style={{ background: 'rgba(255,184,0,0.1)', border: '1px solid rgba(255,184,0,0.3)', color: '#FFB800' }}>
                {pendingCount} Pending
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="neo-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>From Hospital</th>
                  <th>Patient Hash</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {incomingReferrals.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12" style={{ color: 'rgba(203,213,225,0.3)' }}>
                      <div className="text-3xl mb-2">📭</div>
                      <div className="text-sm">No incoming referrals for this hospital</div>
                    </td>
                  </tr>
                ) : (
                  <AnimatePresence>
                    {incomingReferrals.map((r, i) => {
                      const cfg = REFERRAL_STATUS_CONFIG[r.status] ?? REFERRAL_STATUS_CONFIG.Pending
                      return (
                        <motion.tr key={r.id}
                          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }} transition={{ delay: i * 0.05 }}>
                          <td>
                            <span className="font-mono text-xs px-2 py-1 rounded"
                              style={{ background: 'rgba(0,212,255,0.06)', color: '#00D4FF' }}>
                              #{r.id}
                            </span>
                          </td>
                          <td className="font-mono text-xs" style={{ color: 'rgba(0,212,255,0.6)' }}>
                            {shortAddress(r.fromHospital)}
                          </td>
                          <td className="font-mono text-xs" style={{ color: 'rgba(203,213,225,0.4)' }}>
                            {r.patientHashHex.slice(0, 14)}…
                          </td>
                          <td>
                            <span style={{ fontSize: 11, color: 'rgba(203,213,225,0.5)' }}>
                              {r.severity ?? 'medium'}
                            </span>
                          </td>
                          <td>
                            <span className={cfg.badge}>{cfg.label}</span>
                          </td>
                          <td>
                            {r.status === 'Pending' ? (
                              <div className="flex gap-2">
                                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                                  className="neo-btn neo-btn-success px-3 py-1.5 text-xs font-semibold" style={{ borderRadius: '6px' }}
                                  onClick={() => onRespondReferral(r.id, true)}>
                                  Accept
                                </motion.button>
                                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                                  className="neo-btn neo-btn-danger px-3 py-1.5 text-xs font-semibold" style={{ borderRadius: '6px' }}
                                  onClick={() => onRespondReferral(r.id, false)}>
                                  Reject
                                </motion.button>
                              </div>
                            ) : (
                              <span className="text-xs" style={{ color: 'rgba(203,213,225,0.3)' }}>Resolved</span>
                            )}
                          </td>
                        </motion.tr>
                      )
                    })}
                  </AnimatePresence>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default Dashboard
